use crate::error::AppError;
use crate::models::{
    AddColumnRequest, AddConstraintRequest, AlterTableRequest, ColumnChange, ColumnDefinition,
    ConstraintDefinition, CreateIndexRequest, CreateTableRequest, DropColumnRequest,
    DropConstraintRequest, DropIndexRequest, DropTableRequest, RenameTableRequest,
};

use super::MssqlAdapter;

fn column(name: &str, data_type: &str) -> ColumnDefinition {
    ColumnDefinition {
        name: name.into(),
        data_type: data_type.into(),
        nullable: false,
        default_value: None,
        comment: None,
        is_identity: false,
    }
}

fn assert_validation<T: std::fmt::Debug>(result: Result<T, AppError>, needle: &str) {
    assert!(
        matches!(result, Err(AppError::Validation(ref message)) if message.contains(needle)),
        "expected validation containing {needle:?}, got {result:?}"
    );
}

#[tokio::test]
async fn create_table_preview_uses_bracket_quoted_tsql() {
    let req = CreateTableRequest {
        connection_id: "conn".into(),
        schema: "dbo".into(),
        name: "users".into(),
        columns: vec![
            ColumnDefinition {
                is_identity: true,
                ..column("id", "INT")
            },
            ColumnDefinition {
                nullable: true,
                default_value: Some("N'active'".into()),
                ..column("status", "NVARCHAR(32)")
            },
        ],
        primary_key: Some(vec!["id".into()]),
        preview_only: true,
        table_comment: None,
        expected_database: None,
    };

    let sql = MssqlAdapter::new().create_table(&req).await.unwrap().sql;

    assert_eq!(
        sql,
        "CREATE TABLE [dbo].[users] ([id] INT IDENTITY(1,1) NOT NULL, [status] NVARCHAR(32) DEFAULT N'active', PRIMARY KEY ([id]))"
    );
}

#[tokio::test]
async fn create_table_rejects_comments_and_unknown_pk_columns() {
    let mut req = CreateTableRequest {
        connection_id: "conn".into(),
        schema: "dbo".into(),
        name: "users".into(),
        columns: vec![column("id", "INT")],
        primary_key: Some(vec!["missing".into()]),
        preview_only: true,
        table_comment: None,
        expected_database: None,
    };

    assert_validation(MssqlAdapter::new().create_table(&req).await, "not declared");

    req.primary_key = None;
    req.table_comment = Some("internal".into());
    assert!(matches!(
        MssqlAdapter::new().create_table(&req).await,
        Err(AppError::Unsupported(message)) if message.contains("Table comments")
    ));
}

#[tokio::test]
async fn index_preview_supports_default_unique_and_rejects_unmapped_types() {
    let req = CreateIndexRequest {
        connection_id: "conn".into(),
        schema: "dbo".into(),
        table: "users".into(),
        index_name: "idx_users_email".into(),
        columns: vec!["email".into()],
        index_type: "btree".into(),
        is_unique: true,
        preview_only: true,
        expected_database: None,
    };

    let sql = MssqlAdapter::new().create_index(&req).await.unwrap().sql;

    assert_eq!(
        sql,
        "CREATE UNIQUE INDEX [idx_users_email] ON [dbo].[users] ([email])"
    );

    let mut invalid = req;
    invalid.index_type = "hash".into();
    assert_validation(
        MssqlAdapter::new().create_index(&invalid).await,
        "index type",
    );
}

#[tokio::test]
async fn constraint_preview_covers_fk_actions_unique_check_and_drop() {
    let fk = AddConstraintRequest {
        connection_id: "conn".into(),
        schema: "dbo".into(),
        table: "orders".into(),
        constraint_name: "fk_orders_user".into(),
        definition: ConstraintDefinition::ForeignKey {
            columns: vec!["user_id".into()],
            reference_table: "users".into(),
            reference_columns: vec!["id".into()],
            on_delete: Some("CASCADE".into()),
            on_update: Some("NO ACTION".into()),
        },
        preview_only: true,
        expected_database: None,
    };

    let sql = MssqlAdapter::new().add_constraint(&fk).await.unwrap().sql;
    assert_eq!(
        sql,
        "ALTER TABLE [dbo].[orders] ADD CONSTRAINT [fk_orders_user] FOREIGN KEY ([user_id]) REFERENCES [users] ([id]) ON DELETE CASCADE ON UPDATE NO ACTION"
    );

    let unique = AddConstraintRequest {
        constraint_name: "uq_users_email".into(),
        definition: ConstraintDefinition::Unique {
            columns: vec!["email".into()],
        },
        ..fk.clone()
    };
    assert_eq!(
        MssqlAdapter::new()
            .add_constraint(&unique)
            .await
            .unwrap()
            .sql,
        "ALTER TABLE [dbo].[orders] ADD CONSTRAINT [uq_users_email] UNIQUE ([email])"
    );

    let check = AddConstraintRequest {
        constraint_name: "ck_users_age".into(),
        definition: ConstraintDefinition::Check {
            expression: "age >= 0".into(),
        },
        ..fk
    };
    assert_eq!(
        MssqlAdapter::new()
            .add_constraint(&check)
            .await
            .unwrap()
            .sql,
        "ALTER TABLE [dbo].[orders] ADD CONSTRAINT [ck_users_age] CHECK (age >= 0)"
    );

    let drop_req = DropConstraintRequest {
        connection_id: "conn".into(),
        schema: "dbo".into(),
        table: "orders".into(),
        constraint_name: "fk_orders_user".into(),
        preview_only: true,
        expected_database: None,
    };
    assert_eq!(
        MssqlAdapter::new()
            .drop_constraint(&drop_req)
            .await
            .unwrap()
            .sql,
        "ALTER TABLE [dbo].[orders] DROP CONSTRAINT [fk_orders_user]"
    );
}

#[tokio::test]
async fn alter_table_preview_emits_tsql_statement_chain() {
    let req = AlterTableRequest {
        connection_id: "conn".into(),
        schema: "dbo".into(),
        table: "users".into(),
        changes: vec![
            ColumnChange::Add {
                name: "nickname".into(),
                data_type: "NVARCHAR(100)".into(),
                nullable: true,
                default_value: None,
            },
            ColumnChange::Modify {
                name: "email".into(),
                new_data_type: Some("NVARCHAR(255)".into()),
                new_nullable: Some(false),
                new_default_value: None,
                using_expression: None,
                new_comment: None,
            },
            ColumnChange::Drop {
                name: "legacy".into(),
            },
        ],
        preview_only: true,
        expected_database: None,
    };

    let sql = MssqlAdapter::new().alter_table(&req).await.unwrap().sql;

    assert_eq!(
        sql,
        "ALTER TABLE [dbo].[users] ADD [nickname] NVARCHAR(100); DECLARE @df nvarchar(258), @def nvarchar(max); SELECT @df = QUOTENAME(name), @def = definition FROM sys.default_constraints WHERE parent_object_id = OBJECT_ID(N'[dbo].[users]') AND COL_NAME(parent_object_id, parent_column_id) = N'email'; IF @df IS NOT NULL EXEC(N'ALTER TABLE [dbo].[users] DROP CONSTRAINT ' + @df); ALTER TABLE [dbo].[users] ALTER COLUMN [email] NVARCHAR(255) NOT NULL; IF @df IS NOT NULL EXEC(N'ALTER TABLE [dbo].[users] ADD CONSTRAINT ' + @df + N' DEFAULT ' + @def + N' FOR [email]'); ALTER TABLE [dbo].[users] DROP COLUMN [legacy]"
    );
}

// Reason: #2684 — a type-only edit sends `new_default_value: null`, so the
// default swap never ran and an existing DEFAULT constraint failed the type
// change with Msg 5074. The ALTER runs between dropping and re-adding that
// constraint under its own name and definition. (2026-12-29)
#[tokio::test]
async fn alter_table_preview_keeps_existing_default_around_type_only_change() {
    let req = AlterTableRequest {
        connection_id: "conn".into(),
        schema: "dbo".into(),
        table: "users".into(),
        changes: vec![ColumnChange::Modify {
            name: "age".into(),
            new_data_type: Some("BIGINT".into()),
            new_nullable: None,
            new_default_value: None,
            using_expression: None,
            new_comment: None,
        }],
        preview_only: true,
        expected_database: None,
    };

    let sql = MssqlAdapter::new().alter_table(&req).await.unwrap().sql;

    assert_eq!(
        sql,
        "DECLARE @df nvarchar(258), @def nvarchar(max); SELECT @df = QUOTENAME(name), @def = definition FROM sys.default_constraints WHERE parent_object_id = OBJECT_ID(N'[dbo].[users]') AND COL_NAME(parent_object_id, parent_column_id) = N'age'; IF @df IS NOT NULL EXEC(N'ALTER TABLE [dbo].[users] DROP CONSTRAINT ' + @df); ALTER TABLE [dbo].[users] ALTER COLUMN [age] BIGINT; IF @df IS NOT NULL EXEC(N'ALTER TABLE [dbo].[users] ADD CONSTRAINT ' + @df + N' DEFAULT ' + @def + N' FOR [age]')"
    );
}

// Reason: #1071 — the per-row editor (`ddl.modifyColumn: true`) ships
// `new_default_value` on every DEFAULT edit, but this arm answered
// `Unsupported` — a click-then-error. SQL Server binds a DEFAULT as a named
// constraint (no `ALTER COLUMN … SET DEFAULT`), so the swap is drop-then-add,
// with the drop looking the constraint name up at execution time because a
// system-named default is not known to the builder. (2026-10-08)
#[tokio::test]
async fn alter_table_preview_swaps_default_constraint_on_modify() {
    let req = AlterTableRequest {
        connection_id: "conn".into(),
        schema: "dbo".into(),
        table: "users".into(),
        changes: vec![ColumnChange::Modify {
            name: "age".into(),
            new_data_type: None,
            new_nullable: None,
            new_default_value: Some("0".into()),
            using_expression: None,
            new_comment: None,
        }],
        preview_only: true,
        expected_database: None,
    };

    let sql = MssqlAdapter::new().alter_table(&req).await.unwrap().sql;

    assert_eq!(
        sql,
        "DECLARE @df sysname; SELECT @df = name FROM sys.default_constraints WHERE parent_object_id = OBJECT_ID(N'[dbo].[users]') AND COL_NAME(parent_object_id, parent_column_id) = N'age'; IF @df IS NOT NULL EXEC(N'ALTER TABLE [dbo].[users] DROP CONSTRAINT ' + QUOTENAME(@df)); ALTER TABLE [dbo].[users] ADD DEFAULT 0 FOR [age]"
    );
}

// Reason: #1071 — a DEFAULT constraint blocks `ALTER COLUMN` (Msg 5074), so
// when a type change rides along the swap order must be drop → ALTER COLUMN
// → add. (2026-10-08)
#[tokio::test]
async fn alter_table_preview_orders_default_swap_around_alter_column() {
    let req = AlterTableRequest {
        connection_id: "conn".into(),
        schema: "dbo".into(),
        table: "users".into(),
        changes: vec![ColumnChange::Modify {
            name: "age".into(),
            new_data_type: Some("BIGINT".into()),
            new_nullable: Some(false),
            new_default_value: Some("0".into()),
            using_expression: None,
            new_comment: None,
        }],
        preview_only: true,
        expected_database: None,
    };

    let sql = MssqlAdapter::new().alter_table(&req).await.unwrap().sql;

    assert_eq!(
        sql,
        "DECLARE @df sysname; SELECT @df = name FROM sys.default_constraints WHERE parent_object_id = OBJECT_ID(N'[dbo].[users]') AND COL_NAME(parent_object_id, parent_column_id) = N'age'; IF @df IS NOT NULL EXEC(N'ALTER TABLE [dbo].[users] DROP CONSTRAINT ' + QUOTENAME(@df)); ALTER TABLE [dbo].[users] ALTER COLUMN [age] BIGINT NOT NULL; ALTER TABLE [dbo].[users] ADD DEFAULT 0 FOR [age]"
    );
}

// Reason: #1071 — the new default fragment is interpolated verbatim into the
// ADD DEFAULT DDL, so it carries the same `validate_ddl_fragment` guard as the
// Add path. (2026-10-08)
#[tokio::test]
async fn alter_table_rejects_default_value_statement_breakout() {
    let req = AlterTableRequest {
        connection_id: "conn".into(),
        schema: "dbo".into(),
        table: "users".into(),
        changes: vec![ColumnChange::Modify {
            name: "age".into(),
            new_data_type: None,
            new_nullable: None,
            new_default_value: Some("0; DROP TABLE x".into()),
            using_expression: None,
            new_comment: None,
        }],
        preview_only: true,
        expected_database: None,
    };

    assert_validation(MssqlAdapter::new().alter_table(&req).await, "DEFAULT value");
}

#[tokio::test]
async fn remaining_table_column_and_index_preview_paths_emit_tsql() {
    let adapter = MssqlAdapter::new();
    let add_column = AddColumnRequest {
        connection_id: "conn".into(),
        schema: "dbo".into(),
        table: "users".into(),
        column: ColumnDefinition {
            default_value: Some("1".into()),
            ..column("active", "BIT")
        },
        check_expression: Some("[active] IN (0, 1)".into()),
        preview_only: true,
        expected_database: None,
    };
    assert_eq!(
        adapter.add_column(&add_column).await.unwrap().sql,
        "ALTER TABLE [dbo].[users] ADD [active] BIT NOT NULL DEFAULT 1 CHECK ([active] IN (0, 1))"
    );

    let drop_column = DropColumnRequest {
        connection_id: "conn".into(),
        schema: "dbo".into(),
        table: "users".into(),
        column_name: "legacy".into(),
        cascade: false,
        preview_only: true,
        expected_database: None,
    };
    assert_eq!(
        adapter.drop_column(&drop_column).await.unwrap().sql,
        "ALTER TABLE [dbo].[users] DROP COLUMN [legacy]"
    );

    let rename_table = RenameTableRequest {
        connection_id: "conn".into(),
        schema: "dbo".into(),
        table: "users".into(),
        new_name: "people".into(),
        preview_only: true,
        expected_database: None,
    };
    assert_eq!(
        adapter.rename_table(&rename_table).await.unwrap().sql,
        "EXEC sp_rename N'dbo.users', N'people'"
    );

    let drop_index = DropIndexRequest {
        connection_id: "conn".into(),
        schema: "dbo".into(),
        index_name: "idx_users_email".into(),
        table: "users".into(),
        if_exists: true,
        preview_only: true,
        expected_database: None,
    };
    assert_eq!(
        adapter.drop_index(&drop_index).await.unwrap().sql,
        "DROP INDEX IF EXISTS [idx_users_email] ON [dbo].[users]"
    );

    let drop_table = DropTableRequest {
        connection_id: "conn".into(),
        schema: "dbo".into(),
        table: "users".into(),
        cascade: false,
        preview_only: true,
        expected_database: None,
    };
    assert_eq!(
        adapter.drop_table(&drop_table).await.unwrap().sql,
        "DROP TABLE [dbo].[users]"
    );
}

#[tokio::test]
async fn structured_ddl_rejects_unsupported_mssql_boundaries() {
    let adapter = MssqlAdapter::new();
    let drop_table = DropTableRequest {
        connection_id: "conn".into(),
        schema: "dbo".into(),
        table: "users".into(),
        cascade: true,
        preview_only: true,
        expected_database: None,
    };
    assert!(matches!(
        adapter.drop_table(&drop_table).await,
        Err(AppError::Unsupported(message)) if message.contains("DROP TABLE CASCADE")
    ));

    let drop_column = DropColumnRequest {
        connection_id: "conn".into(),
        schema: "dbo".into(),
        table: "users".into(),
        column_name: "legacy".into(),
        cascade: true,
        preview_only: true,
        expected_database: None,
    };
    assert!(matches!(
        adapter.drop_column(&drop_column).await,
        Err(AppError::Unsupported(message)) if message.contains("DROP COLUMN CASCADE")
    ));

    let alter_table = AlterTableRequest {
        connection_id: "conn".into(),
        schema: "dbo".into(),
        table: "users".into(),
        changes: vec![ColumnChange::Modify {
            name: "email".into(),
            new_data_type: Some("NVARCHAR(255)".into()),
            new_nullable: None,
            new_default_value: None,
            using_expression: Some("LOWER(email)".into()),
            new_comment: None,
        }],
        preview_only: true,
        expected_database: None,
    };
    assert!(matches!(
        adapter.alter_table(&alter_table).await,
        Err(AppError::Unsupported(message)) if message.contains("USING expressions")
    ));

    let invalid_fk_action = AddConstraintRequest {
        connection_id: "conn".into(),
        schema: "dbo".into(),
        table: "orders".into(),
        constraint_name: "fk_orders_user".into(),
        definition: ConstraintDefinition::ForeignKey {
            columns: vec!["user_id".into()],
            reference_table: "users".into(),
            reference_columns: vec!["id".into()],
            on_delete: Some("RESTRICT".into()),
            on_update: None,
        },
        preview_only: true,
        expected_database: None,
    };
    assert_validation(
        adapter.add_constraint(&invalid_fk_action).await,
        "referential action",
    );
}

#[tokio::test]
async fn non_preview_requires_open_connection_after_sql_build() {
    let req = CreateIndexRequest {
        connection_id: "conn".into(),
        schema: "dbo".into(),
        table: "users".into(),
        index_name: "idx_users_email".into(),
        columns: vec!["email".into()],
        index_type: "btree".into(),
        is_unique: false,
        preview_only: false,
        expected_database: None,
    };

    let err = MssqlAdapter::new().create_index(&req).await.unwrap_err();

    assert!(matches!(err, AppError::Connection(message) if message.contains("not open")));
}

#[tokio::test]
async fn test_add_column_data_type_with_statement_separator_returns_err() {
    // Reason: raw `data_type` is interpolated verbatim into the ADD COLUMN
    // DDL, so a `;`-carrying value must be rejected by validate_ddl_fragment
    // before it can append a second statement (DDL injection). PG guards this
    // in mutations.rs; the MSSQL add_column path had no direct breakout test.
    // (2026-07-17)
    let req = AddColumnRequest {
        connection_id: "conn".into(),
        schema: "dbo".into(),
        table: "users".into(),
        column: column("active", "int; DROP TABLE x"),
        check_expression: None,
        preview_only: true,
        expected_database: None,
    };
    assert_validation(MssqlAdapter::new().add_column(&req).await, "Data type");
}
