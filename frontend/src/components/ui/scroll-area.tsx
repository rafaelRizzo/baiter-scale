"use client"

import type * as React from "react"
import { ScrollArea as ScrollAreaPrimitive } from "@base-ui/react/scroll-area"
import { cn } from "@/lib/utils"

function ScrollArea({
  className,
  children,
  viewportRef,
  onViewportScroll,
  autoHide = true,
  orientation = "vertical",
  viewportClassName,
  ...props
}: ScrollAreaPrimitive.Root.Props & {
  // eixo(s) que rolam: "horizontal" esconde a rolagem vertical (ex: tabela larga), "both" liga as duas (ex: mapa de calor)
  orientation?: "vertical" | "horizontal" | "both"
  // classes do elemento que rola (ex: max-h para limitar a altura sem fixar a do root)
  viewportClassName?: string
  // padrão: a barra só aparece com o mouse sobre a área ou rolando e some depois (flutua sobre o conteúdo, como nos apps
  // nativos). `false` deixa sempre visível e reservando espaço (ex: dialog de formulário)
  autoHide?: boolean
  // o elemento que rola de fato (scrollTop, scrollHeight) e o scroll dele, para quem controla a posição (ex: chat)
  viewportRef?: React.Ref<HTMLDivElement>
  onViewportScroll?: React.UIEventHandler<HTMLDivElement>
}) {
  const barClass = autoHide
    ? "opacity-0 transition-opacity duration-300 data-hovering:opacity-100 data-scrolling:opacity-100"
    : undefined
  return (
    <ScrollAreaPrimitive.Root
      data-slot="scroll-area"
      className={cn("relative", className)}
      {...props}
    >
      <ScrollAreaPrimitive.Viewport
        ref={viewportRef}
        onScroll={onViewportScroll}
        data-slot="scroll-area-viewport"
        className={cn(
          "size-full rounded-[inherit] outline-none",
          // o estilo inline do Base UI é overflow: scroll, então o `!` é necessário para travar o eixo vertical
          orientation === "horizontal" && "overflow-y-hidden!",
          viewportClassName
        )}
      >
        {children}
      </ScrollAreaPrimitive.Viewport>
      {orientation !== "horizontal" && <ScrollBar className={barClass} />}
      {orientation !== "vertical" && <ScrollBar orientation="horizontal" className={barClass} />}
      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  )
}

function ScrollBar({
  className,
  orientation = "vertical",
  ...props
}: ScrollAreaPrimitive.Scrollbar.Props) {
  return (
    <ScrollAreaPrimitive.Scrollbar
      data-slot="scroll-area-scrollbar"
      data-orientation={orientation}
      orientation={orientation}
      className={cn(
        "flex touch-none p-px transition-colors select-none data-horizontal:h-2.5 data-horizontal:flex-col data-horizontal:border-t data-horizontal:border-t-transparent data-vertical:h-full data-vertical:w-2.5 data-vertical:border-l data-vertical:border-l-transparent",
        className
      )}
      {...props}
    >
      <ScrollAreaPrimitive.Thumb
        data-slot="scroll-area-thumb"
        className="relative flex-1 rounded-full bg-border dark:bg-neutral-700"
      />
    </ScrollAreaPrimitive.Scrollbar>
  )
}

export { ScrollArea, ScrollBar }
