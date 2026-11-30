-- Retain existing partners while making the public partner presentation editable.
ALTER TABLE partners ADD COLUMN description TEXT;
