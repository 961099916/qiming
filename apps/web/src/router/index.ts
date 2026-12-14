import type { PermissionCode } from "@qiming/shared";
import { createRouter, createWebHistory } from "vue-router";
import { authClient } from "../auth/client";
import AccessView from "../views/AccessView.vue";
import LoginView from "../views/LoginView.vue";
import PermissionsView from "../views/PermissionsView.vue";

declare module "vue-router" {
  interface RouteMeta {
    public?: boolean;
    requiresAuth?: boolean;
    permission?: PermissionCode;
  }
}

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", redirect: "/access" },
    {
      path: "/login",
      name: "login",
      component: LoginView,
      meta: { public: true },
    },
    {
      path: "/access",
      name: "access",
      component: AccessView,
      meta: { requiresAuth: true, permission: "user.access" },
    },
    {
      path: "/permissions",
      name: "permissions",
      component: PermissionsView,
      meta: { requiresAuth: true, permission: "perm.manage" },
    },
  ],
});

router.beforeEach(async (to) => {
  const session = await authClient.getSession();

  if (to.meta.public) {
    if (session && to.name === "login") {
      return { name: "access" };
    }
    return true;
  }

  if (!session) {
    return { name: "login", query: { redirect: to.fullPath } };
  }

  const required = to.meta.permission;
  if (required) {
    const ok = await authClient.hasPermission(required);
    if (!ok) {
      // Member hitting /permissions → send to access with notice
      return { name: "access", query: { denied: required } };
    }
  }

  return true;
});
