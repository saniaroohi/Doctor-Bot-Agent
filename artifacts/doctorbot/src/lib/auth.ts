import { AuthTokenGetter, setAuthTokenGetter } from "@workspace/api-client-react";

const tokenGetter: AuthTokenGetter = () => {
  return localStorage.getItem("doctorbot_token");
};

setAuthTokenGetter(tokenGetter);

export const clearAuth = () => {
  localStorage.removeItem("doctorbot_token");
  localStorage.removeItem("doctorbot_role");
  localStorage.removeItem("doctorbot_user");
};

export const setAuth = (token: string, role: string, user: any) => {
  localStorage.setItem("doctorbot_token", token);
  localStorage.setItem("doctorbot_role", role);
  localStorage.setItem("doctorbot_user", JSON.stringify(user));
};

export const getAuthRole = () => {
  return localStorage.getItem("doctorbot_role");
};

export const getAuthToken = () => {
  return localStorage.getItem("doctorbot_token");
};
