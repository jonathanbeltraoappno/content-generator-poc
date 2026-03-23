"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Brand = {
  id: string;
  name: string;
};

type BrandContextValue = {
  activeBrandId: string | null;
  brands: Brand[];
  setActiveBrandId: (id: string | null) => void;
};

const BrandContext = createContext<BrandContextValue | null>(null);

export function useBrand() {
  const ctx = useContext(BrandContext);
  if (!ctx) {
    throw new Error("useBrand must be used within BrandProvider");
  }
  return ctx;
}

type BrandProviderProps = {
  children: React.ReactNode;
  brands: Brand[];
};

export function BrandProvider({ children, brands }: BrandProviderProps) {
  const [activeBrandId, setActiveBrandIdState] = useState<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem("activeBrandId");
    if (stored && brands.some((b) => b.id === stored)) {
      setActiveBrandIdState(stored);
    }
    // Não selecionar automaticamente - deixar null para mostrar tudo
  }, [brands]);

  const setActiveBrandId = (id: string | null) => {
    setActiveBrandIdState(id);
    if (id) {
      localStorage.setItem("activeBrandId", id);
    } else {
      localStorage.removeItem("activeBrandId");
    }
  };

  return (
    <BrandContext.Provider value={{ activeBrandId, brands, setActiveBrandId }}>
      {children}
    </BrandContext.Provider>
  );
}

export function BrandSwitcher() {
  const { activeBrandId, brands, setActiveBrandId } = useBrand();

  if (brands.length === 0) {
    return null; // Esconder se não houver brands
  }

  return (
    <Select
      value={activeBrandId ?? "all"}
      onValueChange={(val) => setActiveBrandId(val === "all" ? null : val)}
    >
      <SelectTrigger className="w-[180px]">
        <SelectValue placeholder="Todas as brands" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">Todas as brands</SelectItem>
        {brands.map((b) => (
          <SelectItem key={b.id} value={b.id}>
            {b.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
