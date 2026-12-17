<script setup>
defineProps({
  eyebrow: { type: String, default: '' },
  title: { type: String, required: true },
  desc: { type: String, default: '' }
})
</script>

<template>
  <section class="border-b border-brand-100 bg-white/70">
    <div class="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-16">
      <p v-if="eyebrow" class="text-xs tracking-[0.3em] text-gold-600">{{ eyebrow }}</p>
      <h1 class="mt-2 text-2xl font-semibold md:text-4xl">{{ title }}</h1>
      <p v-if="desc" class="mt-3 max-w-2xl text-sm leading-relaxed text-brand-800/65 md:text-base">
        {{ desc }}
      </p>
    </div>
  </section>
</template>
