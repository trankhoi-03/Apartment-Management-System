"""Store editable line items for monthly other expenses."""

from alembic import op
import sqlalchemy as sa

revision = "da42b9e85f01"
down_revision = "71bd8c02f649"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("monthly_house_costs", sa.Column("other_expense_lines", sa.JSON(), nullable=True))


def downgrade():
    op.drop_column("monthly_house_costs", "other_expense_lines")
