import "@testing-library/jest-dom/vitest";

import { cleanup, configure } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(cleanup);

// Първото пускане след инсталация е бавно; изчакването е таван, не пауза.
configure({ asyncUtilTimeout: 5000 });

// jsdom не поддържа модалните методи на <dialog>.
HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
HTMLDialogElement.prototype.close = function () {
  this.open = false;
};
window.scrollTo = () => {};

// Без сървър в тестовете: държи се като сайт без настроена база.
vi.mock("@/lib/votes.functions", () => ({
  sendVote: vi.fn(async () => false),
  fetchTotals: vi.fn(async () => null),
  fetchLeaderboard: vi.fn(async () => null),
}));
