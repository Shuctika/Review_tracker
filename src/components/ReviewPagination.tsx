import { Box, Pagination, Typography } from "@mui/material";

interface ReviewPaginationProps {
  page: number;
  totalCount: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  /** Compact mode: no top margin, no wrapping, no "N reviews" text.
   *  Use it when the parent already shows its own "Showing X–Y of Z". */
  compact?: boolean;
}

const ReviewPagination = ({
  page,
  totalCount,
  pageSize = 10,
  onPageChange,
  compact = false,
}: ReviewPaginationProps) => {
  const pageCount = Math.ceil(totalCount / pageSize);

  if (pageCount <= 1) return null;

  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: compact ? "flex-end" : "space-between",
        alignItems: "center",
        flexWrap: compact ? "nowrap" : "wrap",
        gap: compact ? 1.5 : 2,
        mt: compact ? 0 : 3,
      }}
    >
      <Typography
        variant="body2"
        color="text.secondary"
        sx={compact ? { fontSize: 12, whiteSpace: "nowrap" } : undefined}
      >
        {compact
          ? `Page ${page} of ${pageCount}`
          : `${totalCount} reviews · Page ${page} of ${pageCount}`}
      </Typography>

      <Pagination
        count={pageCount}
        page={page}
        onChange={(_, value) => onPageChange(value)}
        color="primary"
        shape="rounded"
        size={compact ? "small" : "medium"}
        sx={{
          "& .MuiPaginationItem-root": {
            transition: "all 0.25s ease",
          },
          "& .Mui-selected": {
            transform: "scale(1.1)",
            boxShadow: "0 2px 8px rgba(53, 106, 230, 0.35)",
          },
        }}
      />
    </Box>
  );
};

export default ReviewPagination;