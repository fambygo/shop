export const messageOf = (error: unknown) => {
  if (error instanceof Error) return error.message
  if (typeof error === "object" && error && "message" in error) return String(error.message)
  return "An error occurred"
}
