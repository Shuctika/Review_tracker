
import {
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
} from "@mui/material";

export type SortOrder =
  | "name_asc"
  | "name_desc"
  | "rating_asc"
  | "rating_desc";

interface ReviewFiltersProps {
  years: string[];
  selectedYear: string;
  selectedMonth: string;
  onYearChange: (year: string) => void;
  onMonthChange: (month: string) => void;
  sortOrder?: SortOrder;
  onSortOrderChange?: (order: SortOrder) => void;
  allowAllYears?: boolean;
}

const months = [
  { label: "All Months", value: "all" },
  { label: "January", value: "01" },
  { label: "February", value: "02" },
  { label: "March", value: "03" },
  { label: "April", value: "04" },
  { label: "May", value: "05" },
  { label: "June", value: "06" },
  { label: "July", value: "07" },
  { label: "August", value: "08" },
  { label: "September", value: "09" },
  { label: "October", value: "10" },
  { label: "November", value: "11" },
  { label: "December", value: "12" },
];

const labelSx = { fontSize: 12.5 };
const selectSx = { fontSize: 12.5 };
const menuItemSx = { fontSize: 12.5 };

const ReviewFilters = ({
  years,
  selectedYear,
  selectedMonth,
  onYearChange,
  onMonthChange,
  sortOrder,
  onSortOrderChange,
  allowAllYears = true,
}: ReviewFiltersProps) => {
  return (
    <Stack
      direction={{ xs: "column", sm: "row" }}
      spacing={2}
      sx={{ mb: 3 }}
    >
      <FormControl size="small" sx={{ minWidth: 120 }}>
        <InputLabel sx={labelSx}>Year</InputLabel>
        <Select
          value={selectedYear}
          label="Year"
          onChange={(event) => onYearChange(event.target.value)}
          sx={selectSx}
        >
          {allowAllYears && (
            <MenuItem value="all" sx={menuItemSx}>
              All Years
            </MenuItem>
          )}

          {years.map((year) => (
            <MenuItem key={year} value={year} sx={menuItemSx}>
              {year}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <FormControl size="small" sx={{ minWidth: 145 }}>
        <InputLabel sx={labelSx}>Month</InputLabel>
        <Select
          value={selectedMonth}
          label="Month"
          onChange={(event) => onMonthChange(event.target.value)}
          sx={selectSx}
        >
          {months.map((month) => (
            <MenuItem key={month.value} value={month.value} sx={menuItemSx}>
              {month.label}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      {sortOrder && onSortOrderChange && (
        <FormControl size="small" sx={{ minWidth: 180 }}>
          <InputLabel sx={labelSx}>Sort By</InputLabel>
          <Select
            value={sortOrder}
            label="Sort By"
            onChange={(event) =>
              onSortOrderChange(event.target.value as SortOrder)
            }
            sx={selectSx}
          >
            <MenuItem value="name_asc" sx={menuItemSx}>
              Name: A–Z
            </MenuItem>
            <MenuItem value="name_desc" sx={menuItemSx}>
              Name: Z–A
            </MenuItem>
            <MenuItem value="rating_asc" sx={menuItemSx}>
              Rating: Low to High
            </MenuItem>
            <MenuItem value="rating_desc" sx={menuItemSx}>
              Rating: High to Low
            </MenuItem>
          </Select>
        </FormControl>
      )}
    </Stack>
  );
};

export default ReviewFilters;
