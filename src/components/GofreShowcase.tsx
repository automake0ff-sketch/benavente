'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Sparkles, Layers } from 'lucide-react';
import { RestaurantConfig } from '@/types';
import { ScrollReveal } from '@/components/ScrollReveal';

interface GofreShowcaseProps {
  config: RestaurantConfig;
}

/**
 * Sección protagonista cinematográfica con profundidad 3D multicapa para el
 * "Gofre de patata con solomillo carbonara".
 *
 * Tecnología 3D: Motor ligero sin dependencias externas basado en perspectiva CSS 3D
 * (`preserve-3d` + múltiples planos Z), física suavizada (lerp) por `requestAnimationFrame`
 * activa únicamente mientras la sección es visible (`IntersectionObserver`), iluminación especular
 * reactiva al puntero, soporte táctil/animación orbital sutil en móvil y respeto estricto a
 * `prefers-reduced-motion`.
 */
export const GofreShowcase: React.FC<GofreShowcaseProps> = ({ config }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  // Referencias para físicas 3D fluidas sin provocar re-renders continuos en React
  const targetRef = useRef({ x: 0, y: 0 });
  const currentRef = useRef({ x: 0, y: 0 });
  const isHoveredRef = useRef(false);
  const isVisibleRef = useRef(false);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [isCoarsePointer, setIsCoarsePointer] = useState(false);
  const [hasCustomPhoto, setHasCustomPhoto] = useState(false);

  const customImage = config.protagonist_image?.trim() || '';

  useEffect(() => {
    setHasCustomPhoto(Boolean(customImage));
  }, [customImage]);

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointerQuery = window.matchMedia('(pointer: coarse)');

    setReducedMotion(motionQuery.matches);
    setIsCoarsePointer(pointerQuery.matches);

    const onMotionChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    const onPointerChange = (e: MediaQueryListEvent) => setIsCoarsePointer(e.matches);

    motionQuery.addEventListener('change', onMotionChange);
    pointerQuery.addEventListener('change', onPointerChange);
    return () => {
      motionQuery.removeEventListener('change', onMotionChange);
      pointerQuery.removeEventListener('change', onPointerChange);
    };
  }, []);

  // Bucle de animación 3D optimizado: solo corre cuando la sección está en pantalla
  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage || reducedMotion) return;

    let rafId = 0;
    let startTime = performance.now();

    const applyTransform = (x: number, y: number) => {
      // x, y en rango [-1, 1]
      const rotY = x * 7.5;
      const rotX = -y * 5.5;
      stage.style.setProperty('--tilt-x', `${rotX.toFixed(3)}deg`);
      stage.style.setProperty('--tilt-y', `${rotY.toFixed(3)}deg`);
      stage.style.setProperty('--shift-x', `${(x * 16).toFixed(2)}px`);
      stage.style.setProperty('--shift-y', `${(y * 12).toFixed(2)}px`);
      stage.style.setProperty('--light-x', `${(50 + x * 32).toFixed(1)}%`);
      stage.style.setProperty('--light-y', `${(45 + y * 28).toFixed(1)}%`);
    };

    const tick = (now: number) => {
      if (!isVisibleRef.current) return;

      // En móvil o cuando el usuario no mueve el ratón, respiración orbital suave
      if (!isHoveredRef.current) {
        const t = (now - startTime) * 0.00085;
        targetRef.current.x = Math.sin(t) * (isCoarsePointer ? 0.42 : 0.25);
        targetRef.current.y = Math.cos(t * 0.8) * (isCoarsePointer ? 0.35 : 0.2);
      }

      // Interpolación suave (lerp)
      currentRef.current.x += (targetRef.current.x - currentRef.current.x) * 0.07;
      currentRef.current.y += (targetRef.current.y - currentRef.current.y) * 0.07;

      applyTransform(currentRef.current.x, currentRef.current.y);
      rafId = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting;
        if (entry.isIntersecting) {
          startTime = performance.now();
          cancelAnimationFrame(rafId);
          rafId = requestAnimationFrame(tick);
        } else {
          cancelAnimationFrame(rafId);
        }
      },
      { threshold: 0.05 }
    );

    observer.observe(section);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(rafId);
    };
  }, [reducedMotion, isCoarsePointer]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    isHoveredRef.current = true;
    targetRef.current = {
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
    };
  };

  const handlePointerLeave = () => {
    isHoveredRef.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (reducedMotion || !stageRef.current || e.touches.length === 0) return;
    const rect = stageRef.current.getBoundingClientRect();
    const touch = e.touches[0];
    const nx = ((touch.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((touch.clientY - rect.top) / rect.height) * 2 - 1;
    isHoveredRef.current = true;
    targetRef.current = {
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
    };
  };

  const handleTouchEnd = () => {
    isHoveredRef.current = false;
  };

  const label = config.protagonist_label || 'BENAVENTE · UNA EXPERIENCIA CON PERSONALIDAD';
  const title = config.protagonist_title || 'NO ES UN GOFRE. ES OTRA HISTORIA.';
  const description =
    config.protagonist_description ||
    'Gofre de patata con solomillo carbonara. Una combinación que rompe con lo esperado y convierte cada bocado en una experiencia diferente.';
  const ctaText = config.protagonist_cta || 'DESCUBRIR NUESTRA CARTA';
  const editorialNote =
    config.protagonist_note ||
    'Presentación editorial de la casa · Fotografía real del plato pendiente de incorporar';

  return (
    <section
      ref={sectionRef}
      id="gofre-protagonista"
      className="relative py-24 sm:py-32 lg:py-36 bg-[#171A16] text-[#FCFAF5] overflow-hidden border-y border-[#344536]/60"
    >
      {/* Capas de fondo cinematográficas: negro carbón + verde oliva profundo + luz cálida */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Textura de ambiente real muy sutil */}
        <img
          src="/images/restaurant/hero-benavente.jpg"
          alt=""
          aria-hidden="true"
          className="w-full h-full object-cover opacity-[0.07] scale-105"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#141713] via-[#1C231C]/92 to-[#141613]" />

        {/* Halos cálidos gastronómicos */}
        <div className="hidden sm:block absolute -top-32 right-1/4 w-[520px] h-[520px] rounded-full bg-[#B96F51]/14 blur-[120px]" />
        <div className="absolute -bottom-32 left-1/5 w-[480px] h-[480px] rounded-full bg-[#344536]/45 blur-[110px]" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">

          {/* Columna de Copy Editorial (5 columnas) */}
          <div className="lg:col-span-5 space-y-6 order-2 lg:order-1">
            <ScrollReveal>
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#344536]/40 border border-[#89957C]/30 backdrop-blur-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-[#B96F51]" />
                <span className="text-[10px] sm:text-[11px] font-bold tracking-[0.22em] uppercase text-[#C4CDBE]">
                  {label}
                </span>
              </div>
            </ScrollReveal>

            <ScrollReveal delayMs={100}>
              <h2 className="font-serif text-4xl sm:text-5xl xl:text-6xl font-bold text-[#FCFAF5] leading-[1.03] tracking-tight">
                {title}
              </h2>
            </ScrollReveal>

            <ScrollReveal delayMs={180}>
              <p className="text-base sm:text-lg text-[#F4F0E7]/80 leading-relaxed font-light max-w-xl">
                {description}
              </p>
            </ScrollReveal>

            {/* Arquitectura conceptual en 3 capas del plato (estrictamente basada en su nombre) */}
            <ScrollReveal delayMs={240}>
              <div className="grid grid-cols-3 gap-2.5 pt-2">
                <div className="p-3 rounded-xl bg-[#252923]/80 border border-[#89957C]/20">
                  <span className="block text-[10px] uppercase tracking-wider text-[#B96F51] font-bold">01 · Base</span>
                  <span className="text-xs font-serif font-semibold text-[#FCFAF5] mt-0.5 block">Gofre de patata</span>
                </div>
                <div className="p-3 rounded-xl bg-[#252923]/80 border border-[#89957C]/20">
                  <span className="block text-[10px] uppercase tracking-wider text-[#89957C] font-bold">02 · Corte</span>
                  <span className="text-xs font-serif font-semibold text-[#FCFAF5] mt-0.5 block">Solomillo</span>
                </div>
                <div className="p-3 rounded-xl bg-[#252923]/80 border border-[#89957C]/20">
                  <span className="block text-[10px] uppercase tracking-wider text-[#C4CDBE] font-bold">03 · Toque</span>
                  <span className="text-xs font-serif font-semibold text-[#FCFAF5] mt-0.5 block">Carbonara</span>
                </div>
              </div>
            </ScrollReveal>

            {/* Botón CTA principal hacia la carta */}
            <ScrollReveal delayMs={300}>
              <div className="pt-3 flex flex-col sm:flex-row sm:items-center gap-4">
                <Link
                  href="#carta"
                  className="inline-flex items-center justify-center gap-3 bg-[#FCFAF5] text-[#252923] hover:bg-[#F4F0E7] px-7 py-4 rounded-full text-xs sm:text-sm font-bold tracking-[0.14em] uppercase transition-all duration-300 shadow-[0_12px_35px_rgba(0,0,0,0.45)] hover:shadow-[0_16px_45px_rgba(185,111,81,0.28)] hover:-translate-y-0.5 group"
                >
                  <span>{ctaText}</span>
                  <ArrowRight className="w-4 h-4 text-[#B96F51] group-hover:translate-x-1 transition-transform" />
                </Link>
                <div className="text-xs text-[#C4CDBE]/75 flex items-center gap-2 pl-1">
                  <Layers className="w-3.5 h-3.5 text-[#89957C] shrink-0" />
                  <span>Categoría «Sabor sin frenos» · 8,50 €</span>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal delayMs={360}>
              <p className="text-[11px] text-[#89957C]/75 pt-2 border-t border-white/10">
                {editorialNote}
              </p>
            </ScrollReveal>
          </div>

          {/* Columna Escenario 3D Interactivo (7 columnas) */}
          <div className="lg:col-span-7 order-1 lg:order-2">
            <ScrollReveal direction="scale">
              <div
                ref={stageRef}
                onPointerMove={handlePointerMove}
                onPointerLeave={handlePointerLeave}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                className="relative mx-auto max-w-xl lg:max-w-none select-none cursor-grab active:cursor-grabbing"
                style={{
                  perspective: '1400px',
                  ['--tilt-x' as string]: '0deg',
                  ['--tilt-y' as string]: '0deg',
                  ['--shift-x' as string]: '0px',
                  ['--shift-y' as string]: '0px',
                  ['--light-x' as string]: '50%',
                  ['--light-y' as string]: '45%',
                }}
              >
                {/* Contenedor con inclinación 3D multicapa */}
                <div
                  className="relative w-full aspect-[4/4.2] sm:aspect-[16/13] transition-transform duration-150 ease-out"
                  style={{
                    transformStyle: 'preserve-3d',
                    transform: reducedMotion
                      ? 'none'
                      : 'rotateX(var(--tilt-x)) rotateY(var(--tilt-y))',
                  }}
                >
                  {/* PLANO Z -60px: Aura lumínica de fondo que reacciona con profundidad */}
                  <div
                    className="absolute -inset-6 rounded-[2.5rem] pointer-events-none"
                    style={{
                      transform: reducedMotion ? 'none' : 'translateZ(-60px)',
                      background:
                        'radial-gradient(circle at var(--light-x) var(--light-y), rgba(185, 111, 81, 0.28), rgba(52, 69, 54, 0.32) 48%, transparent 74%)',
                    }}
                  />

                  {/* PLANO Z -25px: Sombra volumétrica proyectada y anillo arquitectónico */}
                  <div
                    className="absolute inset-4 rounded-3xl border border-[#89957C]/20 bg-[#0F110E]/70 shadow-[0_40px_90px_-15px_rgba(0,0,0,0.85)] pointer-events-none"
                    style={{
                      transform: reducedMotion
                        ? 'none'
                        : 'translateZ(-25px) translate3d(calc(var(--shift-x) * -0.4), calc(var(--shift-y) * -0.4), 0)',
                    }}
                  />

                  {/* PLANO Z +12px: Escenario Visual Principal */}
                  <div
                    className="relative w-full h-full rounded-3xl overflow-hidden border border-[#89957C]/35 bg-[#20241F] shadow-2xl"
                    style={{
                      transform: reducedMotion ? 'none' : 'translateZ(12px)',
                    }}
                  >
                    {hasCustomPhoto ? (
                      /* Si el restaurante sube la fotografía real del gofre desde /admin, se presenta aquí en primer plano */
                      <>
                        <img
                          src={customImage}
                          alt="Gofre de patata con solomillo carbonara en Benavente Gastrobar"
                          className="w-full h-full object-cover scale-105 transition-transform duration-700"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#171A16]/90 via-transparent to-[#171A16]/30" />
                      </>
                    ) : (
                      /* Composición editorial honesta con ambientación real de Benavente Gastrobar cuando aún falta la foto del plato */
                      <>
                        {/* Ambientación real de salón Benavente en claroscuro cálido */}
                        <img
                          src="/images/restaurant/salon-comedor.jpg"
                          alt="Ambiente interior de Benavente Gastrobar en Sevilla Este"
                          className="w-full h-full object-cover opacity-35 scale-105 filter contrast-110 saturate-75"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#141713] via-[#1C231C]/70 to-[#141713]/85" />

                        {/* Centro escultórico 3D de marca y composición gastronómica */}
                        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 sm:p-10 text-center">
                          {/* Anillos concéntricos de plato emulando profundidad cenital */}
                          <div className="relative flex items-center justify-center w-52 h-52 sm:w-64 sm:h-64 rounded-full border border-[#89957C]/35 bg-[#252923]/75 shadow-[inset_0_0_50px_rgba(0,0,0,0.75)]">
                            <div className="absolute inset-3 rounded-full border border-dashed border-[#B96F51]/40" />
                            <div className="absolute inset-7 rounded-full border border-[#FCFAF5]/10 bg-gradient-to-b from-[#344536]/40 to-[#171A16]/90 shadow-2xl flex flex-col items-center justify-center p-5">
                              {/* Sello del logotipo oficial de Benavente */}
                              <div className="bg-[#FCFAF5] px-4 py-2 rounded-xl shadow-lg mb-3 border border-[#89957C]/30">
                                <img
                                  src="/images/brand/logo-benavente.png"
                                  alt="Logotipo oficial de Benavente Gastrobar"
                                  className="h-10 sm:h-12 w-auto object-contain"
                                />
                              </div>
                              <p className="font-serif text-base sm:text-lg font-bold text-[#FCFAF5] leading-tight">
                                Gofre de Patata
                              </p>
                              <p className="text-[11px] sm:text-xs text-[#C4CDBE] tracking-wide mt-0.5">
                                con Solomillo Carbonara
                              </p>
                            </div>
                          </div>

                          {/* Indicación transparente de imagen editorial */}
                          <div className="mt-5 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/50 border border-white/10 text-[10px] sm:text-[11px] text-[#C4CDBE]/85 backdrop-blur-sm">
                            <Sparkles className="w-3 h-3 text-[#B96F51] shrink-0" />
                            <span>Imagen editorial de ambientación · Fotografía del plato en sala pendiente</span>
                          </div>
                        </div>
                      </>
                    )}

                    {/* PLANO Z +65px virtual interior: Reflejo de luz especular reactivo */}
                    <div
                      className="absolute inset-0 pointer-events-none mix-blend-soft-light transition-opacity duration-300"
                      style={{
                        background:
                          'radial-gradient(circle 340px at var(--light-x) var(--light-y), rgba(252, 250, 245, 0.35), transparent 70%)',
                      }}
                    />
                  </div>

                  {/* PLANO Z +44px: Tarjeta flotante superior derecha con volumen real */}
                  <div
                    className="hidden sm:flex absolute -top-4 -right-3 lg:-right-5 items-center gap-2.5 bg-[#FCFAF5] text-[#252923] px-4 py-2.5 rounded-2xl shadow-2xl border border-[#89957C]/30 pointer-events-none"
                    style={{
                      transform: reducedMotion
                        ? 'none'
                        : 'translateZ(46px) translate3d(calc(var(--shift-x) * 0.55), calc(var(--shift-y) * 0.55), 0)',
                    }}
                  >
                    <div className="w-2 h-2 rounded-full bg-[#B96F51]" />
                    <div className="leading-tight">
                      <span className="block text-[9px] font-bold uppercase tracking-widest text-[#89957C]">
                        Sabor sin frenos
                      </span>
                      <span className="font-serif text-sm font-bold text-[#344536]">
                        Propuesta Protagonista
                      </span>
                    </div>
                  </div>

                  {/* PLANO Z +56px: Etiqueta inferior izquierda de profundidad */}
                  <div
                    className="hidden sm:block absolute -bottom-4 left-6 bg-[#344536]/95 backdrop-blur-md text-[#FCFAF5] px-4 py-2.5 rounded-2xl shadow-2xl border border-[#89957C]/40 pointer-events-none"
                    style={{
                      transform: reducedMotion
                        ? 'none'
                        : 'translateZ(56px) translate3d(calc(var(--shift-x) * 0.75), calc(var(--shift-y) * 0.75), 0)',
                    }}
                  >
                    <span className="block text-[9px] uppercase tracking-[0.2em] text-[#C4CDBE] font-semibold">
                      Sevilla Este · Av. Ciencias, 22
                    </span>
                    <span className="font-serif text-base font-bold text-[#FCFAF5]">
                      Gofre · Solomillo · Carbonara
                    </span>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>

        </div>
      </div>
    </section>
  );
};
