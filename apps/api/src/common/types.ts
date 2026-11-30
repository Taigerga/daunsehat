export type AuthUser = {
  id: string;
  email: string;
  role: "USER" | "ADMIN";
};

export type Paginated<T> = {
  items: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};
