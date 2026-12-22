import * as SQLite from 'expo-sqlite';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = (async () => {
      const database = await SQLite.openDatabaseAsync('gymapp.db');
      await database.execAsync('PRAGMA foreign_keys = ON;');
      await database.execAsync(`
        CREATE TABLE IF NOT EXISTS exercises (
          id TEXT PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          primary_muscle TEXT NOT NULL,
          secondary_muscles TEXT NOT NULL DEFAULT '[]',
          equipment TEXT NOT NULL,
          instructions TEXT NOT NULL,
          media_uri TEXT,
          is_custom INTEGER NOT NULL DEFAULT 0,
          is_favorite INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS workouts (
          id TEXT PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          muscle_groups TEXT NOT NULL DEFAULT '[]',
          weekdays TEXT NOT NULL DEFAULT '[]',
          updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS workout_exercises (
          id TEXT PRIMARY KEY NOT NULL,
          workout_id TEXT NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
          exercise_id TEXT NOT NULL REFERENCES exercises(id) ON DELETE RESTRICT,
          order_index INTEGER NOT NULL,
          sets TEXT NOT NULL DEFAULT '[]',
          notes TEXT NOT NULL DEFAULT ''
        );
        CREATE TABLE IF NOT EXISTS sessions (
          id TEXT PRIMARY KEY NOT NULL,
          workout_id TEXT REFERENCES workouts(id) ON DELETE SET NULL,
          workout_name TEXT NOT NULL,
          started_at TEXT NOT NULL,
          ended_at TEXT,
          status TEXT NOT NULL CHECK(status IN ('active', 'completed', 'partial')),
          plan_snapshot TEXT NOT NULL DEFAULT '[]',
          rest_until TEXT,
          rest_started_at TEXT,
          rest_notification_id TEXT
        );
        CREATE TABLE IF NOT EXISTS workout_sets (
          id TEXT PRIMARY KEY NOT NULL,
          session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
          exercise_id TEXT NOT NULL REFERENCES exercises(id) ON DELETE RESTRICT,
          set_number INTEGER NOT NULL,
          load REAL NOT NULL DEFAULT 0,
          reps INTEGER NOT NULL DEFAULT 0,
          unit TEXT NOT NULL DEFAULT 'reps',
          completed_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS body_measurements (
          id TEXT PRIMARY KEY NOT NULL,
          measured_at TEXT NOT NULL,
          weight_kg REAL,
          body_fat_percent REAL,
          notes TEXT NOT NULL DEFAULT '',
          CHECK(weight_kg IS NOT NULL OR body_fat_percent IS NOT NULL)
        );
        CREATE TABLE IF NOT EXISTS preferences (
          id INTEGER PRIMARY KEY CHECK(id = 1),
          data TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS reminders (
          id TEXT PRIMARY KEY NOT NULL,
          kind TEXT NOT NULL,
          schedule TEXT NOT NULL,
          enabled INTEGER NOT NULL DEFAULT 0
        );
        CREATE INDEX IF NOT EXISTS idx_sessions_started ON sessions(started_at);
        CREATE INDEX IF NOT EXISTS idx_sets_exercise ON workout_sets(exercise_id, completed_at);
      `);
      const sessionColumns = await database.getAllAsync<{ name: string }>('PRAGMA table_info(sessions)');
      const columnNames = new Set(sessionColumns.map((column) => column.name));
      if (!columnNames.has('plan_snapshot')) {
        await database.execAsync("ALTER TABLE sessions ADD COLUMN plan_snapshot TEXT NOT NULL DEFAULT '[]'");
      }
      if (!columnNames.has('rest_until')) {
        await database.execAsync('ALTER TABLE sessions ADD COLUMN rest_until TEXT');
      }
      if (!columnNames.has('rest_started_at')) {
        await database.execAsync('ALTER TABLE sessions ADD COLUMN rest_started_at TEXT');
      }
      if (!columnNames.has('rest_notification_id')) {
        await database.execAsync('ALTER TABLE sessions ADD COLUMN rest_notification_id TEXT');
      }
      const setColumns = await database.getAllAsync<{ name: string }>('PRAGMA table_info(workout_sets)');
      if (!setColumns.some((column) => column.name === 'unit')) {
        await database.execAsync("ALTER TABLE workout_sets ADD COLUMN unit TEXT NOT NULL DEFAULT 'reps'");
      }
      await database.execAsync('PRAGMA user_version = 4');
      return database;
    })();
  }
  return databasePromise;
}
