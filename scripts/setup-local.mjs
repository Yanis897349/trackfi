import { randomBytes } from "node:crypto"
import { readFile, writeFile } from "node:fs/promises"

for (const path of ["apps/api/.dev.vars", "apps/web/.env.local"]) {
  const example = await readFile(`${path}.example`, "utf8")
  const contents = example.replace(
    /^BETTER_AUTH_SECRET=$/m,
    `BETTER_AUTH_SECRET=${randomBytes(32).toString("base64url")}`
  )
  try {
    await writeFile(path, contents, { flag: "wx", mode: 0o600 })
    console.log(`Created ${path}`)
  } catch (error) {
    if (error.code !== "EEXIST") throw error
    console.log(`Kept existing ${path}`)
  }
}
