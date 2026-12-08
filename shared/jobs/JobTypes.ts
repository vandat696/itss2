export const jobTypes = ["INTERNSHIP", "PART_TIME"] as const;
export const jobLabels = {
  INTERNSHIP: "Thực tập",
  PART_TIME: "Việc làm thêm",
} satisfies Record<(typeof jobTypes)[number], string>;
