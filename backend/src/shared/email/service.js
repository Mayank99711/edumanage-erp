import nodemailer from "nodemailer";

export function readEmailConfig(env = process.env) {
  const enabled = env.SMTP_ENABLED === "true";

  if (!enabled) {
    return { enabled: false };
  }

  const required = [
    "SMTP_HOST",
    "SMTP_PORT",
    "SMTP_USER",
    "SMTP_PASSWORD",
    "SMTP_FROM",
    "APP_PUBLIC_URL"
  ];

  const missing = required.filter(
    key => !String(env[key] || "").trim()
  );

  if (missing.length) {
    throw new Error(
      `Missing email configuration: ${missing.join(", ")}`
    );
  }

  const port = Number(env.SMTP_PORT);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("Invalid SMTP_PORT");
  }

  if (!["true", "false"].includes(env.SMTP_SECURE)) {
    throw new Error("Invalid SMTP_SECURE configuration");
  }

  const publicUrl = new URL(env.APP_PUBLIC_URL);

  if (!["http:", "https:"].includes(publicUrl.protocol)) {
    throw new Error("Invalid application URL");
  }

  if (
    publicUrl.username ||
    publicUrl.password ||
    publicUrl.search ||
    publicUrl.hash
  ) {
    throw new Error(
      "Application URL contains unsupported components"
    );
  }

  if (
    env.NODE_ENV === "production" &&
    publicUrl.protocol !== "https:"
  ) {
    throw new Error("Production activation requires HTTPS");
  }

  return {
    enabled: true,
    host: env.SMTP_HOST,
    port,
    secure: env.SMTP_SECURE === "true",
    user: env.SMTP_USER,
    password: env.SMTP_PASSWORD,
    from: env.SMTP_FROM,
    publicUrl: publicUrl.origin
  };
}

export function createEmailService(env = process.env) {
  const config = readEmailConfig(env);

  if (!config.enabled) {
    return {
      enabled: false,

      async sendActivation() {
        throw new Error("Email delivery is not configured");
      }
    };
  }

  const transport = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    requireTLS: !config.secure,

    auth: {
      user: config.user,
      pass: config.password
    },

    tls: {
      minVersion: "TLSv1.2",
      rejectUnauthorized: true
    },

    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
    disableFileAccess: true,
    disableUrlAccess: true
  });

  return {
    enabled: true,

    async verify() {
      return transport.verify();
    },

    async sendPasswordReset({ email, token }) {
      if (typeof email !== "string" || !email.includes("@") || /[\r\n]/.test(email) || typeof token !== "string" || token.length < 32 || token.length > 256) throw new Error("Invalid reset request");
      const link = new URL("/reset-password", config.publicUrl);
      link.hash = new URLSearchParams({token}).toString();
      const result = await transport.sendMail({from:config.from,to:email,subject:"Reset your EduManage password",text:["Use this single-use link to reset your password:",link.toString(),"The link expires in 30 minutes. If you did not request it, ignore this email."].join("\n")});
      if (!result.accepted?.length) throw new Error("Email provider did not accept recipient");
      return {accepted:true};
    },

    async sendActivation({ email, token }) {
      if (
        typeof email !== "string" ||
        !email.includes("@") ||
        /[\r\n]/.test(email)
      ) {
        throw new Error("Invalid recipient");
      }

      if (
        typeof token !== "string" ||
        token.length < 32 ||
        token.length > 256
      ) {
        throw new Error("Invalid activation token");
      }

      const link = new URL("/activate", config.publicUrl);

      link.hash = new URLSearchParams({ token }).toString();

      const result = await transport.sendMail({
        from: config.from,
        to: email,
        subject: "Activate your EduManage account",

        text: [
          "Welcome to EduManage.",
          "",
          "Use the following link to create your account password:",
          link.toString(),
          "",
          "This link expires after 24 hours and can only be used once.",
          "",
          "Institution access requires administrator authorization.",
          "",
          "If you were not expecting this email, please ignore it."
        ].join("\n")
      });

      if (!result.accepted?.length) {
        throw new Error(
          "Email provider did not accept the recipient"
        );
      }

      return { accepted: true };
    }
  };
}
