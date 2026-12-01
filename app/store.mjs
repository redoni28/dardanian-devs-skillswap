import { DatabaseSync } from 'node:sqlite';

export class SkillSwapStore {
  constructor(filename) {
    this.db = new DatabaseSync(filename);
    this.db.exec(`
      PRAGMA foreign_keys = ON;
      PRAGMA busy_timeout = 3000;
      CREATE TABLE IF NOT EXISTS students (
        id INTEGER PRIMARY KEY, name TEXT NOT NULL,
        bio TEXT NOT NULL DEFAULT '', learningInterests TEXT NOT NULL DEFAULT ''
      );
      CREATE TABLE IF NOT EXISTS listings (
        id INTEGER PRIMARY KEY, ownerId INTEGER NOT NULL REFERENCES students(id),
        title TEXT NOT NULL, description TEXT NOT NULL, category TEXT NOT NULL,
        availabilityNote TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
      );
      CREATE TABLE IF NOT EXISTS requests (
        id INTEGER PRIMARY KEY, listingId INTEGER NOT NULL REFERENCES listings(id),
        learnerId INTEGER NOT NULL REFERENCES students(id),
        startAt INTEGER NOT NULL, endAt INTEGER NOT NULL CHECK (endAt > startAt),
        meetingDetails TEXT NOT NULL, message TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN
          ('PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED', 'COMPLETED'))
      );
      CREATE INDEX IF NOT EXISTS requests_status_time ON requests(status, startAt, endAt);
    `);
    this.seed();
  }

  transaction(work) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = work();
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  seed() {
    this.transaction(() => {
      if (this.students().length) return;
      const addStudent = this.db.prepare('INSERT INTO students VALUES (?, ?, ?, ?)');
      addStudent.run(1, 'Arta', 'I like making ideas easier to understand.', 'Web design, guitar');
      addStudent.run(2, 'Dren', 'I enjoy helping others get started with coding.', 'Public speaking');
      addStudent.run(3, 'Nora', 'I practice creative skills outside class.', 'Databases, spreadsheets');
      this.saveListing(1, { title: 'Spreadsheets from scratch', category: 'Academics',
        description: 'Learn formulas, filters, and how to turn class data into a simple chart.',
        availabilityNote: 'Usually free after afternoon classes.' });
      this.saveListing(2, { title: 'Get started with JavaScript', category: 'Technology',
        description: 'Build a tiny interactive web page together. Beginners welcome.',
        availabilityNote: 'Tuesday and Thursday afternoons.' });
      this.saveListing(3, { title: 'Better slides in Figma', category: 'Creative',
        description: 'Practice layout, typography, and spacing on a short class presentation.',
        availabilityNote: 'Available most Wednesdays.' });
      this.saveListing(1, { title: 'Practice presentation skills', category: 'Languages',
        description: 'Rehearse a short talk and get friendly feedback on pacing and clarity.',
        availabilityNote: 'Flexible on weekday mornings.' });
    });
  }

  students() {
    return this.db.prepare('SELECT id, name FROM students ORDER BY id').all();
  }

  studentById(id) {
    return this.db.prepare('SELECT * FROM students WHERE id = ?').get(id);
  }

  updateStudent(id, { name, bio, learningInterests }) {
    this.db.prepare('UPDATE students SET name = ?, bio = ?, learningInterests = ? WHERE id = ?')
      .run(name, bio, learningInterests, id);
  }

  listingById(id) {
    return this.db.prepare('SELECT * FROM listings WHERE id = ?').get(id);
  }

  saveListing(ownerId, { title, description, category, availabilityNote }, id) {
    if (id !== undefined) {
      this.db.prepare(`UPDATE listings SET title = ?, description = ?, category = ?, availabilityNote = ?
        WHERE id = ? AND ownerId = ?`).run(title, description, category, availabilityNote, id, ownerId);
      return id;
    }
    return this.db.prepare(`INSERT INTO listings(ownerId, title, description, category, availabilityNote)
      VALUES (?, ?, ?, ?, ?)`).run(ownerId, title, description, category, availabilityNote).lastInsertRowid;
  }

  archiveListing(id) {
    this.db.prepare('UPDATE listings SET active = 0 WHERE id = ?').run(id);
  }

  findActiveListings(query, category) {
    return this.db.prepare(`SELECT l.id, l.ownerId, l.title, l.description, l.category, l.availabilityNote,
      s.name AS ownerName FROM listings AS l JOIN students AS s ON l.ownerId = s.id
      WHERE l.active = 1 AND (? = '' OR l.category = ?)
      AND (? = '' OR instr(lower(l.title), lower(?)) > 0 OR instr(lower(l.description), lower(?)) > 0)
      ORDER BY l.title COLLATE NOCASE, l.id`).all(category, category, query, query, query);
  }

  ownedListings(studentId) {
    return this.db.prepare(`SELECT * FROM listings WHERE ownerId = ? ORDER BY active DESC, id DESC`).all(studentId);
  }

  addRequest({ listingId, learnerId, startAt, endAt, meetingDetails, message }) {
    return this.db.prepare(`INSERT INTO requests(listingId, learnerId, startAt, endAt, meetingDetails, message)
      VALUES (?, ?, ?, ?, ?, ?)`).run(listingId, learnerId, startAt, endAt, meetingDetails, message).lastInsertRowid;
  }

  requestById(id) {
    return this.db.prepare(`SELECT r.*, l.ownerId AS tutorId FROM requests AS r
      JOIN listings AS l ON r.listingId = l.id WHERE r.id = ?`).get(id);
  }

  hasAcceptedOverlap({ id, learnerId, tutorId, startAt, endAt }) {
    return Boolean(this.db.prepare(`SELECT 1 FROM requests AS r JOIN listings AS l ON r.listingId = l.id
      WHERE r.id != ? AND r.status = 'ACCEPTED' AND r.startAt < ? AND ? < r.endAt
      AND (r.learnerId IN (?, ?) OR l.ownerId IN (?, ?)) LIMIT 1`)
      .get(id, endAt, startAt, learnerId, tutorId, learnerId, tutorId));
  }

  saveRequestStatus(request) {
    this.db.prepare('UPDATE requests SET status = ? WHERE id = ?').run(request.status, request.id);
  }

  requestsFor(studentId) {
    return this.db.prepare(`SELECT r.*, l.ownerId AS tutorId, l.title AS listingTitle,
      learner.name AS learnerName, tutor.name AS tutorName FROM requests AS r
      JOIN listings AS l ON r.listingId = l.id JOIN students AS learner ON r.learnerId = learner.id
      JOIN students AS tutor ON l.ownerId = tutor.id WHERE r.learnerId = ? OR l.ownerId = ?
      ORDER BY r.startAt, r.id`).all(studentId, studentId);
  }

  close() { this.db.close(); }
}
