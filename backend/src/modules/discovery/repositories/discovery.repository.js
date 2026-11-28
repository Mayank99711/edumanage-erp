// Public projection. Never return unpublished or inactive institution data.
const visible = {
  approved: true, published: true, type: { active: true },
  OR: [{ categoryId: null }, { category: { active: true, OR: [{ parentId: null }, { parent: { active: true, parentId: null } }] } }],
};
const fields = {
  slug: true, name: true, location: true, description: true, featured: true,
  type: { select: { name: true, slug: true } },
  category: { select: { name: true, slug: true, parent: { select: { name: true, slug: true } } } },
};
export function discoveryRepository(db) {
  return {
    taxonomy() {
      return db.instituteType.findMany({
        where: { active: true },
        select: { name: true, slug: true, categories: {
          where: { active: true, parentId: null }, orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
          select: { name: true, slug: true, description: true, children: {
            where: { active: true }, orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }], select: { name: true, slug: true },
          } },
        } },
      });
    },
    list(filters, { page, limit, sort }) {
      const where = { AND: [visible, ...filters] };
      return db.$transaction([
        db.institute.findMany({
          where,
          select: { ...fields, sections: { where: { published: true, title: { startsWith: 'Home:' } }, select: { title: true, content: true, published: true }, orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }], take: 10 } },
          skip: (page - 1) * limit, take: limit,
          orderBy: sort === 'name' ? [{ name: 'asc' }, { id: 'asc' }] : [{ createdAt: 'desc' }, { id: 'asc' }],
        }), db.institute.count({ where }),
      ]);
    },
    logo(slug) {
      return db.institute.findFirst({ where: { AND: [visible, { slug }] }, select: { id: true, mediaKey: true } });
    },
    profile(slug) {
      return db.institute.findFirst({
        where: { AND: [visible, { slug }] },
        select: { ...fields, mediaKey: true, academicHierarchy: { select: { template: { select: { definition: true } } } }, sections: { where: { published: true }, orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }], select: { title: true, content: true } } },
      });
    },
  };
}
