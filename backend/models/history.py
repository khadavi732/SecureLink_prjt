"""Semua query riwayat selalu dibatasi user_id, termasuk detail/update/delete."""

from database import get_db


def list_history(user_id, limit, offset):
    connection = get_db()
    items = connection.execute(
        """SELECT * FROM simulation_history WHERE user_id = ?
           ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?""",
        (user_id, limit, offset),
    ).fetchall()
    total = connection.execute(
        "SELECT count(*) FROM simulation_history WHERE user_id = ?", (user_id,)
    ).fetchone()[0]
    return [dict(row) for row in items], total


def get_history(simulation_id, user_id):
    row = get_db().execute(
        "SELECT * FROM simulation_history WHERE id = ? AND user_id = ?",
        (simulation_id, user_id),
    ).fetchone()
    return dict(row) if row is not None else None


def create_history(user_id, title, scenario_type, result_status, notes):
    connection = get_db()
    with connection:
        cursor = connection.execute(
            """INSERT INTO simulation_history
               (user_id, title, scenario_type, result_status, notes)
               VALUES (?, ?, ?, ?, ?)""",
            (user_id, title, scenario_type, result_status, notes),
        )
    return get_history(cursor.lastrowid, user_id)


def update_history(simulation_id, user_id, changes):
    fields = [field for field in ("title", "notes") if field in changes]
    # Nama kolom hanya berasal dari whitelist di atas, tidak dari input SQL klien.
    assignments = ", ".join(f"{field} = ?" for field in fields)
    values = [changes[field] for field in fields]
    connection = get_db()
    with connection:
        cursor = connection.execute(
            f"""UPDATE simulation_history SET {assignments},
                updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
                WHERE id = ? AND user_id = ?""",
            (*values, simulation_id, user_id),
        )
    if cursor.rowcount == 0:
        return None
    return get_history(simulation_id, user_id)


def delete_history(simulation_id, user_id):
    connection = get_db()
    with connection:
        cursor = connection.execute(
            "DELETE FROM simulation_history WHERE id = ? AND user_id = ?",
            (simulation_id, user_id),
        )
    return cursor.rowcount > 0
