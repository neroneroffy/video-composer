import { getDb, saveDatabase } from './database.js';

// Helper function to run query and get all results
function queryAll(sql, params = []) {
  const db = getDb();
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const results = [];
  while (stmt.step()) {
    const row = stmt.getAsObject();
    results.push(row);
  }
  stmt.free();
  return results;
}

// Helper function to run query and get single result
function queryOne(sql, params = []) {
  const results = queryAll(sql, params);
  return results.length > 0 ? results[0] : null;
}

// Helper function to run insert/update/delete
function runSql(sql, params = []) {
  const db = getDb();
  db.run(sql, params);

  // Get last insert row id
  // Note: sql.js last_insert_rowid() may not work reliably
  const lastIdResult = db.exec('SELECT last_insert_rowid() as id');
  const lastInsertRowid = lastIdResult[0]?.values[0]?.[0];

  saveDatabase();
  return { lastInsertRowid };
}

// Projects repository
export const projectsRepo = {
  findAll() {
    return queryAll('SELECT * FROM projects ORDER BY updated_at DESC');
  },

  findById(id) {
    return queryOne('SELECT * FROM projects WHERE id = ?', [id]);
  },

  create(data) {
    runSql(
      `INSERT INTO projects (title, markdown_content, render_mode, status, config)
       VALUES (?, ?, ?, ?, ?)`,
      [
        data.title,
        data.markdown_content,
        data.render_mode || 'single',
        data.status || 'draft',
        data.config ? JSON.stringify(data.config) : null
      ]
    );

    // Query for the newly created project by title and content
    // This is more reliable than last_insert_rowid() in sql.js
    const result = queryOne(
      'SELECT * FROM projects WHERE title = ? AND markdown_content = ? ORDER BY id DESC LIMIT 1',
      [data.title, data.markdown_content]
    );
    return result;
  },

  update(id, data) {
    const fields = [];
    const values = [];

    if (data.title !== undefined) {
      fields.push('title = ?');
      values.push(data.title);
    }
    if (data.markdown_content !== undefined) {
      fields.push('markdown_content = ?');
      values.push(data.markdown_content);
    }
    if (data.render_mode !== undefined) {
      fields.push('render_mode = ?');
      values.push(data.render_mode);
    }
    if (data.status !== undefined) {
      fields.push('status = ?');
      values.push(data.status);
    }
    if (data.config !== undefined) {
      fields.push('config = ?');
      values.push(data.config ? JSON.stringify(data.config) : null);
    }

    fields.push("updated_at = datetime('now')");
    values.push(id);

    runSql(`UPDATE projects SET ${fields.join(', ')} WHERE id = ?`, values);
    return this.findById(id);
  },

  delete(id) {
    runSql('DELETE FROM projects WHERE id = ?', [id]);
    return { changes: 1 };
  }
};

// Scenes repository
export const scenesRepo = {
  findByProjectId(projectId) {
    return queryAll('SELECT * FROM scenes WHERE project_id = ? ORDER BY scene_order', [projectId]);
  },

  create(data) {
    const result = runSql(
      `INSERT INTO scenes (project_id, scene_order, content, plain_text, audio_path, audio_duration, word_timings)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        data.project_id,
        data.scene_order,
        JSON.stringify(data.content),
        data.plain_text,
        data.audio_path || null,
        data.audio_duration || null,
        data.word_timings ? JSON.stringify(data.word_timings) : null
      ]
    );
    return result.lastInsertRowid;
  },

  updateAudio(id, audioPath, audioDuration, wordTimings) {
    runSql(
      `UPDATE scenes SET audio_path = ?, audio_duration = ?, word_timings = ? WHERE id = ?`,
      [audioPath, audioDuration, JSON.stringify(wordTimings), id]
    );
    return { changes: 1 };
  },

  deleteByProjectId(projectId) {
    runSql('DELETE FROM scenes WHERE project_id = ?', [projectId]);
    return { changes: 1 };
  }
};

// Tasks repository
export const tasksRepo = {
  findById(id) {
    return queryOne('SELECT * FROM tasks WHERE id = ?', [id]);
  },

  findByProjectId(projectId) {
    return queryAll('SELECT * FROM tasks WHERE project_id = ? ORDER BY created_at DESC', [projectId]);
  },

  create(data) {
    const result = runSql(
      `INSERT INTO tasks (project_id, type, status, progress, error_message)
       VALUES (?, ?, ?, ?, ?)`,
      [
        data.project_id,
        data.type,
        data.status || 'pending',
        data.progress || 0,
        data.error_message || null
      ]
    );
    return this.findById(result.lastInsertRowid);
  },

  updateStatus(id, status, progress, errorMessage = null) {
    const updates = ['status = ?', 'progress = ?'];
    const values = [status, progress];

    if (status === 'processing' && progress === 0) {
      updates.push("started_at = datetime('now')");
    }
    if (status === 'completed') {
      updates.push("completed_at = datetime('now')");
    }
    if (errorMessage) {
      updates.push('error_message = ?');
      values.push(errorMessage);
    }

    values.push(id);
    runSql(`UPDATE tasks SET ${updates.join(', ')} WHERE id = ?`, values);
    return { changes: 1 };
  }
};

// Videos repository
export const videosRepo = {
  findById(id) {
    return queryOne('SELECT * FROM videos WHERE id = ?', [id]);
  },

  findByProjectId(projectId) {
    return queryAll('SELECT * FROM videos WHERE project_id = ? ORDER BY created_at DESC', [projectId]);
  },

  create(data) {
    const result = runSql(
      `INSERT INTO videos (project_id, file_path, file_size, duration, resolution)
       VALUES (?, ?, ?, ?, ?)`,
      [
        data.project_id,
        data.file_path,
        data.file_size || null,
        data.duration || null,
        data.resolution || null
      ]
    );
    return this.findById(result.lastInsertRowid);
  },

  delete(id) {
    runSql('DELETE FROM videos WHERE id = ?', [id]);
    return { changes: 1 };
  }
};

// Generation records repository
export const recordsRepo = {
  findAll(limit = 20, offset = 0) {
    return queryAll(
      'SELECT * FROM generation_records ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [limit, offset]
    );
  },

  count() {
    const result = queryOne('SELECT COUNT(*) as count FROM generation_records');
    return result?.count || 0;
  },

  findById(id) {
    return queryOne('SELECT * FROM generation_records WHERE id = ?', [id]);
  },

  create(data) {
    const result = runSql(
      `INSERT INTO generation_records (
        project_id, project_title, render_mode, status, progress, progress_message, config
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        data.project_id,
        data.project_title,
        data.render_mode,
        data.status || 'pending',
        data.progress || 0,
        data.progress_message || null,
        data.config ? JSON.stringify(data.config) : null
      ]
    );
    return this.findById(result.lastInsertRowid);
  },

  update(id, data) {
    const fields = [];
    const values = [];

    if (data.status !== undefined) {
      fields.push('status = ?');
      values.push(data.status);
    }
    if (data.progress !== undefined) {
      fields.push('progress = ?');
      values.push(data.progress);
    }
    if (data.progress_message !== undefined) {
      fields.push('progress_message = ?');
      values.push(data.progress_message);
    }
    if (data.video_id !== undefined) {
      fields.push('video_id = ?');
      values.push(data.video_id);
    }
    if (data.duration !== undefined) {
      fields.push('duration = ?');
      values.push(data.duration);
    }
    if (data.file_size !== undefined) {
      fields.push('file_size = ?');
      values.push(data.file_size);
    }
    if (data.resolution !== undefined) {
      fields.push('resolution = ?');
      values.push(data.resolution);
    }
    if (data.error_message !== undefined) {
      fields.push('error_message = ?');
      values.push(data.error_message);
    }
    if (data.status === 'processing') {
      fields.push("started_at = datetime('now')");
    }
    if (data.status === 'completed') {
      fields.push("completed_at = datetime('now')");
    }
    if (data.status === 'failed') {
      fields.push("failed_at = datetime('now')");
    }

    if (fields.length === 0) return this.findById(id);

    values.push(id);
    runSql(`UPDATE generation_records SET ${fields.join(', ')} WHERE id = ?`, values);
    return this.findById(id);
  },

  delete(id) {
    runSql('DELETE FROM generation_records WHERE id = ?', [id]);
    return { changes: 1 };
  }
};

// Generation logs repository
export const logsRepo = {
  findByRecordId(recordId) {
    return queryAll(
      'SELECT * FROM generation_logs WHERE record_id = ? ORDER BY created_at ASC',
      [recordId]
    );
  },

  create(recordId, level, message) {
    runSql(
      'INSERT INTO generation_logs (record_id, level, message) VALUES (?, ?, ?)',
      [recordId, level, message]
    );
    return { changes: 1 };
  },

  info(recordId, message) {
    return this.create(recordId, 'info', message);
  },

  warn(recordId, message) {
    return this.create(recordId, 'warn', message);
  },

  error(recordId, message) {
    return this.create(recordId, 'error', message);
  }
};
