DROP TRIGGER IF EXISTS update_todos_updated_at ON todos;
DROP INDEX IF EXISTS idx_todos_created_at;
DROP INDEX IF EXISTS idx_todos_done;
DROP TABLE IF EXISTS todos;
