import net from "node:net";
import path from "path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

function isHostPortOpen(host: string, port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    socket.setTimeout(300);

    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });

    socket.once("timeout", () => {
      socket.destroy();
      resolve(false);
    });

    socket.once("error", () => {
      socket.destroy();
      resolve(false);
    });
  });
}

async function resolveDevPort(): Promise<number> {
  const [ipv4InUse, ipv6InUse] = await Promise.all([
    isHostPortOpen("127.0.0.1", 3000),
    isHostPortOpen("::1", 3000),
  ]);

  return ipv4InUse || ipv6InUse ? 3001 : 3000;
}

// https://vite.dev/config/
export default defineConfig(async () => {
  const port = await resolveDevPort();

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    server: {
      port,
      strictPort: false,
    },
    preview: {
      port,
      strictPort: false,
    },
  };
});
