import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.join(process.cwd(), '.data');
const DB_PATH = path.join(DATA_DIR, 'funny-chobi.sqlite');

declare global {
  var __funnyChobiDb: DatabaseSync | undefined;
  var __funnyChobiDbInitialized: boolean | undefined;
}

const SAMPLE_POSTS = [
  {
    title: 'Monday Morning Video Call Supervisor',
    slug: 'monday-morning-video-call-supervisor',
    caption:
      'When the meeting could have been a two-line email, and even the office cat looks ready to resign before noon.',
    alt_text:
      'Ink cartoon of a grumpy chubby tabby cat wearing a crooked tie sitting behind a laptop during a Monday video meeting with a mug of tea.',
    image_url: '/images/samples/chobi_cat_meeting_1797252324463.jpg',
    width: 1200,
    height: 896,
    format: 'jpg',
    view_count: 142,
    days_ago: 6,
  },
  {
    title: 'এক বার ওয়াই-ফাইয়ের খোঁজে (The Quest for One Wi-Fi Bar)',
    slug: 'quest-for-one-wifi-bar',
    caption:
      'রাত দুইটার সময় যখন রাউটারের ঠিক নিচে দাঁড়িয়েও নেটওয়ার্ক থাকে না, তখন চেয়ারের মিনারই একমাত্র ভরসা।',
    alt_text:
      'Humorous black ink drawing of a person standing on a tall precarious stack of chairs holding a phone toward the ceiling to catch Wi-Fi.',
    image_url: '/images/samples/chobi_wifi_search_1797252325257.jpg',
    width: 1024,
    height: 1024,
    format: 'jpg',
    view_count: 218,
    days_ago: 5,
  },
  {
    title: 'Wrong Target Before First Tea',
    slug: 'wrong-target-before-first-tea',
    caption:
      'Brain.exe has not finished booting yet. Never operate a hot kettle before your first cup of morning cha.',
    alt_text:
      'Funny ink illustration of a sleepy worker pouring hot tea from a kettle directly onto a laptop keyboard instead of the empty cup beside it.',
    image_url: '/images/samples/chobi_monday_tea_1797252324510.jpg',
    width: 1200,
    height: 896,
    format: 'jpg',
    view_count: 185,
    days_ago: 4,
  },
  {
    title: 'জ্যামে বসে শান্তির চা (Calm Amidst the Honking)',
    slug: 'calm-amidst-the-honking',
    caption:
      'পুরো শহর হর্ন বাজিয়ে অস্থির, আর রিকশাওয়ালা মামা নির্বিকার চিত্তে খবরের কাগজ আর গরম চায়ে মগ্ন।',
    alt_text:
      'Cartoon illustration of a cheerful cycle-rickshaw driver peacefully reading a newspaper and drinking tea in a chaotic traffic jam while a pigeon watches.',
    image_url: '/images/samples/chobi_rickshaw_traffic_1797252324755.jpg',
    width: 1200,
    height: 896,
    format: 'jpg',
    view_count: 274,
    days_ago: 3,
  },
  {
    title: 'Five More Minutes Escaped',
    slug: 'five-more-minutes-escaped',
    caption:
      'The 7:00 AM alarm clock decided today it refuses to be snoozed and sprinted right out of the bedroom.',
    alt_text:
      'Comic ink drawing of an alarm clock wearing sneakers running across the floor while a tired sleeper tries to catch it with a butterfly net.',
    image_url: '/images/samples/chobi_alarm_clock_1797252324691.jpg',
    width: 1024,
    height: 1024,
    format: 'jpg',
    view_count: 163,
    days_ago: 2,
  },
  {
    title: 'বৃষ্টির বিকেলে চায়ের দার্শনিক (Rainy Afternoon Philosopher)',
    slug: 'rainy-afternoon-tea-philosopher',
    caption:
      'জানালার বাইরে ঝুম বৃষ্টি আর চায়ের কাপে গভীর জীবনদর্শন—এই চড়ুই পাখিটার মতোই শান্ত হোক আপনার বিকেল।',
    alt_text:
      'Charming ink drawing of a round fluffy sparrow wearing small spectacles perched thoughtfully on the rim of a steaming teacup beside a rainy window.',
    image_url: '/images/samples/chobi_chai_philosopher_1797252326396.jpg',
    width: 896,
    height: 1200,
    format: 'jpg',
    view_count: 196,
    days_ago: 1,
  },
];

function initDatabase(db: DatabaseSync) {
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  const migrationPath = path.join(process.cwd(), 'migrations', '0001_initial.sql');
  const migrationSql = fs.readFileSync(migrationPath, 'utf8');
  db.exec(migrationSql);

  const row = db.prepare('SELECT COUNT(*) as count FROM posts').get() as
    | { count: number }
    | undefined;

  if (!row || Number(row.count) === 0) {
    const insertStmt = db.prepare(`
      INSERT INTO posts (
        title, slug, caption, alt_text, image_url, cloudinary_public_id,
        width, height, format, status, view_count, created_at, updated_at, published_at
      ) VALUES (
        ?, ?, ?, ?, ?, '',
        ?, ?, ?, 'published', ?, datetime('now', ?), datetime('now', ?), datetime('now', ?)
      )
    `);

    for (const post of SAMPLE_POSTS) {
      const offset = `-${post.days_ago} days`;
      insertStmt.run(
        post.title,
        post.slug,
        post.caption,
        post.alt_text,
        post.image_url,
        post.width,
        post.height,
        post.format,
        post.view_count,
        offset,
        offset,
        offset
      );
    }
  }
}

function toPlainRow<T extends Record<string, unknown>>(row: T): T {
  return { ...row };
}

export interface PlainStatement {
  all(...params: unknown[]): Record<string, unknown>[];
  get(...params: unknown[]): Record<string, unknown> | undefined;
  run(...params: unknown[]): { changes: number | bigint; lastInsertRowid: number | bigint };
}

export interface PlainDatabase {
  exec(sql: string): void;
  prepare(sql: string): PlainStatement;
}

export function getDb(): PlainDatabase {
  if (!globalThis.__funnyChobiDb) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    globalThis.__funnyChobiDb = new DatabaseSync(DB_PATH);
  }
  if (!globalThis.__funnyChobiDbInitialized) {
    initDatabase(globalThis.__funnyChobiDb);
    globalThis.__funnyChobiDbInitialized = true;
  }
  const rawDb = globalThis.__funnyChobiDb;
  return {
    exec(sql: string) {
      rawDb.exec(sql);
    },
    prepare(sql: string): PlainStatement {
      const stmt = rawDb.prepare(sql);
      return {
        all(...params: unknown[]) {
          return stmt.all(...params).map(toPlainRow);
        },
        get(...params: unknown[]) {
          const row = stmt.get(...params);
          return row ? toPlainRow(row) : undefined;
        },
        run(...params: unknown[]) {
          return stmt.run(...params);
        },
      };
    },
  };
}
