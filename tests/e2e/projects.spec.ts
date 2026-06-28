import { test, expect } from "@playwright/test";

function generateCPF(): string {
  const num = () => Math.floor(Math.random() * 9);
  const n = Array.from({ length: 9 }, num);
  
  let d1 = 0;
  for (let i = 0; i < 9; i++) d1 += n[i] * (10 - i);
  d1 = 11 - (d1 % 11);
  if (d1 >= 10) d1 = 0;
  n.push(d1);

  let d2 = 0;
  for (let i = 0; i < 10; i++) d2 += n[i] * (11 - i);
  d2 = 11 - (d2 % 11);
  if (d2 >= 10) d2 = 0;
  n.push(d2);

  return n.join("");
}

test.describe("Projetos CRUD", () => {
  let userEmail: string;

  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
    // Registro rápido de um novo usuário para isolar cada teste
    await page.getByRole("button", { name: "Cadastro", exact: true }).click();
    const uniqueId = Date.now() + Math.floor(Math.random() * 1000);
    userEmail = `projuser_${uniqueId}@example.com`;
    await page.locator('input[name="name"]').fill("Project Tester");
    await page.locator('input[name="cpf"]').fill(generateCPF());
    await page.locator('input[name="email"]').fill(userEmail);
    await page.locator('input[name="password"]').fill("P@ssword123");
    await page.locator('input[name="confirmPassword"]').fill("P@ssword123");
    await page.getByRole("button", { name: "Criar conta" }).click();

    // Esperar cadastro concluir
    await expect(page.locator("text=Cadastro realizado! Agora faça login.")).toBeVisible();

    // Login
    await page.locator('input[name="email"]').fill(userEmail);
    await page.locator('input[name="password"]').fill("P@ssword123");
    await page.getByRole("button", { name: "Entrar" }).click();

    await page.waitForURL("**/dashboard");
  });

  test("Fluxo completo de CRUD de Projeto - Sucesso", async ({ page }) => {
    await page.getByRole("link", { name: "Tarefas" }).click();
    await page.waitForURL("**/projetos");
    await expect(page.locator("text=Nenhuma Tarefa Cadastrada")).toBeVisible();

    await page.getByRole("button", { name: "Nova Tarefa" }).click();
    await page.waitForURL("**/projetos/novo");

    const projTitle = "Projeto E2E Teste";
    const projDesc = "Descrição do projeto E2E.";
    await page.locator('input[name="title"]').fill(projTitle);
    await page.locator('textarea[name="description"]').fill(projDesc);
    await page.getByRole("button", { name: "Criar projeto" }).click();

    await page.waitForURL("**/projetos");
    await expect(page.locator(`text=${projTitle}`)).toBeVisible();
    await expect(page.locator(`text=${projDesc}`)).toBeVisible();

    const projectCard = page.locator("article", { hasText: projTitle });
    await projectCard.getByRole("button", { name: "Editar" }).click();

    const updatedTitle = "Projeto E2E Teste Editado";
    const updatedDesc = "Descrição editada do projeto E2E.";
    await page.locator('input[name="title"]').fill(updatedTitle);
    await page.locator('textarea[name="description"]').fill(updatedDesc);
    await page.getByRole("button", { name: "Salvar alterações" }).click();

    await page.waitForURL("**/projetos");
    await expect(page.locator(`text=${updatedTitle}`)).toBeVisible();
    await expect(page.locator(`text=${updatedDesc}`)).toBeVisible();

    const updatedCard = page.locator("article", { hasText: updatedTitle });
    await updatedCard.getByRole("button", { name: "Tarefas" }).click();
    await expect(page.locator(`text=${updatedTitle}`)).toBeVisible();
    await expect(page.locator(`text=${updatedDesc}`)).toBeVisible();

    await page.getByRole("button", { name: "← Voltar para projetos" }).click();
    await page.waitForURL("**/projetos");

    page.on("dialog", async (dialog) => {
      expect(dialog.message()).toContain("Tem certeza que deseja excluir este projeto?");
      await dialog.accept();
    });

    const cardToDelete = page.locator("article", { hasText: updatedTitle });
    await cardToDelete.getByRole("button", { name: "Excluir" }).click();

    await expect(page.locator(`text=${updatedTitle}`)).not.toBeVisible();
  });

  test("Criação de Projeto - Falha (Validações de título)", async ({ page }) => {
    await page.getByRole("link", { name: "Tarefas" }).click();
    await page.waitForURL("**/projetos");

    await page.getByRole("button", { name: "Nova Tarefa" }).click();
    await page.waitForURL("**/projetos/novo");

    await page.getByRole("button", { name: "Criar projeto" }).click();
    await expect(page.locator("text=Nome do projeto é obrigatório.")).toBeVisible();

    await page.locator('input[name="title"]').fill("ab");
    await page.getByRole("button", { name: "Criar projeto" }).click();
    await expect(page.locator("text=Nome do projeto deve ter pelo menos 3 caracteres.")).toBeVisible();
  });
});
