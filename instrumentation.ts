/**
 * Roda uma vez por processo, antes de atender requisições: garante schema e
 * primeiro administrador. Idempotente e protegido por advisory lock, então
 * várias instâncias (Render escala horizontalmente) podem subir juntas.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  try {
    const { migrate, seed } = await import("./lib/schema");
    await migrate();
    await seed();
  } catch (err) {
    // Não derruba o processo: um crash-loop esconde a mensagem real.
    console.error(
      "[startup] falha ao preparar o banco:",
      err instanceof Error ? err.message : err
    );
  }
}
