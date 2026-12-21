"""Store transaction accounting month and monthly expense details."""

from alembic import op
import sqlalchemy as sa

revision = "e36a8d795c14"
down_revision = "da42b9e85f01"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("transactions", sa.Column("accounting_month", sa.String(7), nullable=True))
    op.add_column("transactions", sa.Column("expense_category", sa.String(12), nullable=True))
    op.add_column("transactions", sa.Column("quantity", sa.Numeric(10, 2), nullable=True))
    op.create_index(
        "uq_completed_utility_house_month", "transactions",
        ["house_id", "accounting_month", "expense_category"], unique=True,
        postgresql_where=sa.text("status = 'completed' AND expense_category IN ('electricity', 'water', 'internet')"),
    )


def downgrade():
    op.drop_index("uq_completed_utility_house_month", table_name="transactions")
    op.drop_column("transactions", "quantity")
    op.drop_column("transactions", "expense_category")
    op.drop_column("transactions", "accounting_month")
