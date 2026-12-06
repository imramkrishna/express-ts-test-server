type Severity = "DEBUG" | "INFO" | "WARNING";

// One JSON object per line so Cloud Logging picks up severity and fields.
function write(severity: Severity, message: string, fields: Record<string, unknown>) {
  console.log(JSON.stringify({ severity, message, ...fields }));
}

export const log = {
  debug: (message: string, fields: Record<string, unknown> = {}) => write("DEBUG", message, fields),
  info: (message: string, fields: Record<string, unknown> = {}) => write("INFO", message, fields),
  warn: (message: string, fields: Record<string, unknown> = {}) => write("WARNING", message, fields),
};
