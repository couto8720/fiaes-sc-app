describe("Admin Authentication", () => {
  it("displays login page", () => {
    cy.visit("/admin/login");
    cy.contains("Entrar", { matchCase: false }).should("exist");
  });

  it("login form has email and password fields", () => {
    cy.visit("/admin/login");
    cy.get('input[type="email"]').should("exist");
    cy.get('input[type="password"]').should("exist");
    cy.get('button[type="submit"]').should("exist");
  });

  it("só tem entrada com email e palavra-passe (sem Google/Microsoft)", () => {
    cy.visit("/admin/login");
    cy.contains("Google", { matchCase: false }).should("not.exist");
    cy.contains("Microsoft", { matchCase: false }).should("not.exist");
  });

  it("shows password reset link", () => {
    cy.visit("/admin/login");
    cy.contains("Esqueci-me da palavra-passe", { matchCase: false }).should("exist");
  });
});
