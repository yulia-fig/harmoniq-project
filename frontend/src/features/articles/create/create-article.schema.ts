import * as Yup from "yup";

const MAX_IMAGE_SIZE = 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const safeTrim = (value: unknown): unknown => typeof value === "string" ? value.trim() : value;

export const createArticleSchema = Yup.object({
  title: Yup.string().transform((value) => safeTrim(value) as string | undefined).min(3, "Title must contain at least 3 characters").max(48, "Title must contain at most 48 characters").required("Title is required"),
  article: Yup.string().transform((value) => safeTrim(value) as string | undefined).min(100, "Article must contain at least 100 characters").max(4000, "Article must contain at most 4000 characters").required("Article is required"),
  image: Yup.mixed<File>().required("Article image is required").test("fileSize", "Image size must not exceed 1 MB", (value) => !value || value.size <= MAX_IMAGE_SIZE).test("fileType", "Only JPEG, PNG and WEBP images are allowed", (value) => !value || ALLOWED_IMAGE_TYPES.includes(value.type)),
  publicationDate: Yup.string().required("Publication date is required").matches(/^\d{4}-\d{2}-\d{2}$/, "Date must have format YYYY-MM-DD"),
});
