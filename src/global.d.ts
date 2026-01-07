// Global type declarations

// Chrome Extension API types
declare const chrome: {
  storage: {
    sync: {
      get(keys: string | string[] | null, callback: (items: { [key: string]: any }) => void): void;
      set(items: { [key: string]: any }, callback?: () => void): void;
    };
  };
  tabs: {
    query(queryInfo: { active?: boolean; currentWindow?: boolean }, callback: (tabs: chrome.tabs.Tab[]) => void): void;
    create(createProperties: { url: string }): void;
  };
  runtime: {
    openOptionsPage(): void;
    getURL(path: string): string;
  };
};

declare namespace chrome {
  namespace tabs {
    interface Tab {
      id?: number;
      url?: string;
      active?: boolean;
      windowId?: number;
    }
  }
}

declare namespace NodeJS {
  interface Module {
    exports?: any;
  }
}

