"use client";

import { useActionState } from "react";
import { toggleNotifications } from "@/app/actions/settings";

export default function NotificationToggle({ enabled }: { enabled: boolean }) {
  const [, formAction] = useActionState(toggleNotifications, null);

  return (
    <form action={formAction}>
      <label className="relative inline-flex items-center cursor-pointer">
        <input
          type="checkbox"
          name="notify_enabled"
          className="peer sr-only"
          defaultChecked={enabled}
          onChange={(e) => e.currentTarget.form?.requestSubmit()}
        />
        <span className="switch"></span>
      </label>
    </form>
  );
}