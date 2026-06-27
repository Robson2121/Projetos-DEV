import React from "react";
import * as LucideIcons from "lucide-react";
import { Persona } from "../types";
import { PERSONAS } from "../data";

interface PersonaSelectorProps {
  selectedPersonaId: string;
  onSelectPersona: (id: string) => void;
  disabled?: boolean;
}

export default function PersonaSelector({
  selectedPersonaId,
  onSelectPersona,
  disabled = false
}: PersonaSelectorProps) {
  
  const getIconComponent = (iconName: string, className = "h-5 w-5") => {
    const IconComp = (LucideIcons as any)[iconName];
    if (IconComp) {
      return <IconComp className={className} />;
    }
    return <LucideIcons.Sparkles className={className} />;
  };

  return (
    <div className="space-y-2 select-none" id="persona-selector">
      <div className="text-[11px] uppercase font-bold text-slate-400 tracking-wider">Selecione o Assistente Especializado</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 gap-3">
        {PERSONAS.map((persona) => {
          const isSelected = persona.id === selectedPersonaId;
          return (
            <button
              key={persona.id}
              disabled={disabled}
              onClick={() => onSelectPersona(persona.id)}
              className={`flex flex-col text-left p-3.5 rounded-2xl border transition-all duration-150 relative ${
                disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
              } ${
                isSelected
                  ? "bg-indigo-50/70 border-indigo-500 shadow-sm scale-[1.01]"
                  : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50"
              }`}
            >
              <div className="flex items-center gap-2.5 mb-2">
                <div className={`p-2 rounded-xl border ${
                  isSelected 
                    ? "bg-indigo-100/80 text-indigo-700 border-indigo-200" 
                    : "bg-slate-50 text-slate-600 border-slate-100"
                }`}>
                  {getIconComponent(persona.icon, "h-4 w-4")}
                </div>
                <div className="font-sans font-bold text-slate-900 text-xs sm:text-sm leading-tight">
                  {persona.name}
                </div>
              </div>
              <p className="text-slate-500 text-[11px] sm:text-xs leading-normal font-sans">
                {persona.description}
              </p>
              {isSelected && (
                <div className="absolute top-2.5 right-2.5 h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
