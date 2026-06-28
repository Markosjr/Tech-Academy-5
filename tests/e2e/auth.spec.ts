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

test.describe("Autenticação e Cadastro de Usuário", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
  });

  test("Cadastro de usuário - Sucesso", async ({ page }) => {
    await page.getByRole("button", { name: "Cadastro", exact: true }).click();

    const uniqueId = Date.now();
    const email = `testuser_${uniqueId}@example.com`;
    const cpf = generateCPF();

    await page.locator('input[name="name"]').fill("Test E2E User");
    await page.locator('input[name="cpf"]').fill(cpf);
    await page.locator('input[name="email"]').fill(email);
    await page.locator('input[name="password"]').fill("P@ssword123");
    await page.locator('input[name="confirmPassword"]').fill("P@ssword123");

    await page.getByRole("button", { name: "Criar conta" }).click();

    // Deve mostrar mensagem de sucesso
    await expect(page.locator("text=Cadastro realizado! Agora faça login.")).toBeVisible();

    // Deve redirecionar ou trocar para a tela de login preenchendo o email cadastrado
    await expect(page.locator('input[name="email"]')).toHaveValue(email);
  });

  test("Cadastro de usuário - Falha (CPF inválido e senhas divergentes)", async ({ page }) => {
    await page.getByRole("button", { name: "Cadastro", exact: true }).click();

    await page.locator('input[name="name"]').fill("Test E2E User Fail");
    await page.locator('input[name="cpf"]').fill("11111111111"); // CPF inválido
    await page.locator('input[name="email"]').fill("testfail@example.com");
    await page.locator('input[name="password"]').fill("P@ssword123");
    await page.locator('input[name="confirmPassword"]').fill("P@ssword321"); // Divergente

    await page.getByRole("button", { name: "Criar conta" }).click();

    await expect(page.locator("text=CPF inválido.")).toBeVisible();

    await page.locator('input[name="cpf"]').fill(generateCPF());
    await page.getByRole("button", { name: "Criar conta" }).click();
    await expect(page.locator("text=As senhas não coincidem.")).toBeVisible();
  });

  test("Login - Sucesso", async ({ page }) => {
    // Primeiro criamos um usuário para garantir que ele existe
    await page.getByRole("button", { name: "Cadastro", exact: true }).click();
    const uniqueId = Date.now();
    const email = `loginuser_${uniqueId}@example.com`;
    await page.locator('input[name="name"]').fill("Login Test User");
    await page.locator('input[name="cpf"]').fill(generateCPF());
    await page.locator('input[name="email"]').fill(email);
    await page.locator('input[name="password"]').fill("P@ssword123");
    await page.locator('input[name="confirmPassword"]').fill("P@ssword123");
    await page.getByRole("button", { name: "Criar conta" }).click();

    // ESSE ERA O PONTO CHAVE: Esperar o cadastro concluir e voltar pro login
    await expect(page.locator("text=Cadastro realizado! Agora faça login.")).toBeVisible();

    // Agora fazemos login
    await page.locator('input[name="email"]').fill(email);
    await page.locator('input[name="password"]').fill("P@ssword123");
    await page.getByRole("button", { name: "Entrar" }).click();

    await page.waitForURL("**/dashboard");
    await expect(page.locator("text=Visão Geral")).toBeVisible();
  });

  test("Login - Falha (Credenciais inválidas)", async ({ page }) => {
    await page.locator('input[name="email"]').fill("nonexistent_user_e2e@example.com");
    await page.locator('input[name="password"]').fill("WrongPassword123");
    await page.getByRole("button", { name: "Entrar" }).click();

    await expect(page.locator("text=Credenciais inválidas")).toBeVisible();
  });
});
