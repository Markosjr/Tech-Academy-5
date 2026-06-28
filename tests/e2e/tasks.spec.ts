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

test.describe("Sub-tarefas CRUD", () => {
  let userEmail: string;

  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
    // Registro rápido de um novo usuário para isolar cada teste
    await page.getByRole("button", { name: "Cadastro", exact: true }).click();
    const uniqueId = Date.now() + Math.floor(Math.random() * 1000);
    userEmail = `taskuser_${uniqueId}@example.com`;
    await page.locator('input[name="name"]').fill("Task Tester");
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

  test("Fluxo completo de CRUD de Tarefa dentro de um Projeto - Sucesso", async ({ page }) => {
    // 1. Criar um projeto primeiro
    await page.getByRole("link", { name: "Tarefas" }).click();
    await page.waitForURL("**/projetos");
    await page.getByRole("button", { name: "Nova Tarefa" }).click();
    await page.waitForURL("**/projetos/novo");

    const projTitle = "Projeto para Tasks";
    await page.locator('input[name="title"]').fill(projTitle);
    await page.getByRole("button", { name: "Criar projeto" }).click();
    await page.waitForURL("**/projetos");

    // 2. Entrar nos detalhes do projeto (tela de sub-tarefas)
    const projectCard = page.locator("article", { hasText: projTitle });
    await projectCard.getByRole("button", { name: "Tarefas" }).click();

    // 3. Criar uma Tarefa
    await expect(page.locator("text=Nenhuma tarefa encontrada.")).toBeVisible();

    const taskTitle = "Minha sub-tarefa E2E";
    await page.locator('input[placeholder="O que precisa ser feito?"]').fill(taskTitle);
    await page.getByRole("button", { name: "Adicionar" }).click();

    // Deve aparecer na lista
    await expect(page.locator("text=Nenhuma tarefa encontrada.")).not.toBeVisible();
    await expect(page.locator(`text=${taskTitle}`)).toBeVisible();

    // O checkbox deve estar desmarcado inicialmente
    const checkbox = page.locator('input[type="checkbox"]');
    await expect(checkbox).not.toBeChecked();

    // 4. Edição/Toggle Status (Marcar como concluída)
    await checkbox.click();
    await expect(checkbox).toBeChecked();

    // Desmarcar novamente
    await checkbox.click();
    await expect(checkbox).not.toBeChecked();

    // 5. Exclusão de Tarefa
    page.on("dialog", async (dialog) => {
      expect(dialog.message()).toContain("Excluir tarefa?");
      await dialog.accept();
    });

    await page.getByRole("button", { name: "Excluir" }).click();

    // Deve sumir da lista
    await expect(page.locator(`text=${taskTitle}`)).not.toBeVisible();
    await expect(page.locator("text=Nenhuma tarefa encontrada.")).toBeVisible();
  });

  test("Criação de Tarefa - Ignora se vazio", async ({ page }) => {
    // 1. Criar um projeto primeiro
    await page.getByRole("link", { name: "Tarefas" }).click();
    await page.waitForURL("**/projetos");
    await page.getByRole("button", { name: "Nova Tarefa" }).click();
    await page.locator('input[name="title"]').fill("Projeto Tasks Vazio");
    await page.getByRole("button", { name: "Criar projeto" }).click();

    const projectCard = page.locator("article", { hasText: "Projeto Tasks Vazio" });
    await projectCard.getByRole("button", { name: "Tarefas" }).click();

    // Tentar adicionar tarefa vazia
    await page.locator('input[placeholder="O que precisa ser feito?"]').fill("   ");
    await page.getByRole("button", { name: "Adicionar" }).click();

    // A lista deve continuar vazia
    await expect(page.locator("text=Nenhuma tarefa encontrada.")).toBeVisible();
  });
});
