import { createApi } from "@reduxjs/toolkit/query/react";
import axiosBaseQuery from "./axiosBaseQuery";

export const baseApi = createApi({
  reducerPath: "baseApi",
  baseQuery: axiosBaseQuery(),
  tagTypes: ["USER", "ROLE", "VENDOR", "BRANCH", "CUSTOMER", "CATEGORY", "SUBCATEGORY", "BRAND", "VARIANT", "SUPPLIER", "WAREHOUSE", "BLOG", "AVAILABILITY", "ADDRESS", "PRODUCT", "INSPECTION", "CONTACT", "STATE"],
  endpoints: () => ({}),
});
