import axios from "axios";
import { login, logout } from "./account.service";

jest.mock("axios");

beforeEach(() => {
  jest.resetAllMocks();
});

test("a new login waits for the pending logout and its account cleanup", async () => {
  let finishLogout;
  axios.get.mockReturnValueOnce(
    new Promise(resolve => {
      finishLogout = resolve;
    })
  );
  const clearAccount = jest.fn();
  const newSession = { isSuccess: true, user: { email: "tester@example.com" } };
  axios.post.mockResolvedValueOnce({ data: newSession });

  const signOut = logout().then(clearAccount);
  const signIn = login("tester@example.com", "test-password");
  await Promise.resolve();

  expect(axios.get).toHaveBeenCalledWith("/api/accounts/logout");
  const loginStartedEarly = axios.post.mock.calls.length !== 0;
  finishLogout({ data: "Logout successful" });
  await signOut;

  expect(loginStartedEarly).toBe(false);
  await expect(signIn).resolves.toEqual(newSession);
  expect(clearAccount.mock.invocationCallOrder[0]).toBeLessThan(
    axios.post.mock.invocationCallOrder[0]
  );
});

test("a failed logout does not prevent the next login", async () => {
  const error = new Error("Logout request failed");
  axios.get.mockRejectedValueOnce(error);
  axios.post.mockResolvedValueOnce({ data: { isSuccess: true } });

  const signOut = logout();
  const signIn = login("tester@example.com", "test-password");

  await expect(signOut).rejects.toBe(error);
  await expect(signIn).resolves.toEqual({ isSuccess: true });
});
