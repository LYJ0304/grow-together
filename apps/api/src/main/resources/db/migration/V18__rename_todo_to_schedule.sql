ALTER TABLE todo RENAME TO schedule;

ALTER TABLE schedule RENAME CONSTRAINT todo_pkey TO schedule_pkey;
ALTER TABLE schedule RENAME CONSTRAINT todo_diary_id_fkey TO schedule_diary_id_fkey;
ALTER TABLE schedule RENAME CONSTRAINT todo_user_id_fkey TO schedule_user_id_fkey;
ALTER TABLE schedule RENAME CONSTRAINT todo_duration_range TO schedule_duration_range;
ALTER TABLE schedule RENAME CONSTRAINT todo_child_reaction_values TO schedule_child_reaction_values;
ALTER TABLE schedule RENAME CONSTRAINT todo_reaction_requires_completion TO schedule_reaction_requires_completion;

ALTER INDEX ix_todo_diary_id RENAME TO ix_schedule_diary_id;
ALTER INDEX ix_todo_user_date_time RENAME TO ix_schedule_user_date_time;
ALTER SEQUENCE todo_id_seq RENAME TO schedule_id_seq;
