"use client";

import { removePlatformLink } from "./actions";

export default function RemovePlatformButton({ id, name }: { id: string; name: string }) {
  return (
    <form
      action={removePlatformLink}
      onSubmit={(event) => {
        if (!window.confirm(`Remove "${name}" from the course selection page?`)) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="admin-course-delete" type="submit">Delete</button>
    </form>
  );
}
