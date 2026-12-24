// Brings a database, however old, to what this version of the app expects.
// migrations: the texts of 001-..., 002-... in the right order.
export async function migrate(db, migrations) {
  const [[{ user_version: found }]] = await db.run([["PRAGMA user_version"]]);
  if (found > migrations.length) {
    throw new Error("the data is from a newer version of the app, please update");
  }
  for (let number = found + 1; number <= migrations.length; number++) {
    // script() does everything in one transaction, the new number included.
    await db.script(`${migrations[number - 1]}\nPRAGMA user_version = ${number};\n`);
  }
  return found;
}
