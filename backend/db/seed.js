// db/seed.js
// Run once with `npm run seed` to create a management (admin) account and
// some starter categories/candidates so the app is usable immediately.
// Safe to re-run: it skips anything that already exists.

const bcrypt = require('bcryptjs');
const db = require('./database');

function upsertManagementUser() {
  const existing = db.prepare('SELECT id FROM users WHERE index_number = ?').get('ADMIN001');
  if (existing) {
    console.log('Management account already exists (index number: ADMIN001).');
    return;
  }
  const passwordHash = bcrypt.hashSync('Admin@1234', 10);
  db.prepare(
    `INSERT INTO users (index_number, full_name, password_hash, role) VALUES (?, ?, ?, 'management')`
  ).run('ADMIN001', 'Electoral Committee', passwordHash);
  console.log('Created management account -> index number: ADMIN001 / password: Admin@1234');
  console.log('IMPORTANT: change this password before real use.');
}

function seedCategoriesAndCandidates() {
  const categories = [
    {
      name: 'School Prefect',
      description: 'Overall head student representative',
      candidates: ['Ama Boateng', 'Kwame Asare'],
    },
    {
      name: 'Assistant Prefect',
      description: 'Deputy to the School Prefect',
      candidates: ['Efua Mensah', 'Yaw Owusu'],
    },
    {
      name: 'Sports Captain',
      description: 'Leads school sports and athletics activities',
      candidates: ['Kojo Antwi', 'Adjoa Darko'],
    },
  ];

  const insertCategory = db.prepare('INSERT INTO categories (name, description) VALUES (?, ?)');
  const insertCandidate = db.prepare(
    'INSERT INTO candidates (category_id, name) VALUES (?, ?)'
  );
  const findCategory = db.prepare('SELECT id FROM categories WHERE name = ?');

  for (const cat of categories) {
    let row = findCategory.get(cat.name);
    if (!row) {
      const result = insertCategory.run(cat.name, cat.description);
      row = { id: result.lastInsertRowid };
      console.log(`Created category: ${cat.name}`);
    } else {
      console.log(`Category already exists, skipping: ${cat.name}`);
      continue;
    }
    for (const candidateName of cat.candidates) {
      insertCandidate.run(row.id, candidateName);
    }
  }
}

upsertManagementUser();
seedCategoriesAndCandidates();
console.log('Seeding complete.');
