import { imagesOptimizer } from "@vinext/cloudflare/images/images-optimizer"
import { cloudflare } from "@cloudflare/vite-plugin"
import { defineConfig } from "vite"
import vinext from "vinext"

export default defineConfig({
  plugins: [
    vinext({
      images: { optimizer: imagesOptimizer() }
    }),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"]
      }
    })
  ]
})
