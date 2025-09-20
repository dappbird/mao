declare class Emitter {
     on(event: string, fn: Function): Emitter;
     once(event: string, fn: Function): Emitter;
     addEventListener(event: string, fn: Function): Emitter;
     off(event: string, fn: Function): Emitter;
     removeListener(event: string): Emitter;
     removeAllListeners(): Emitter;
     removeEventListener(event: string, fn: Function): Emitter;
     emit(event: string): Emitter;
     listeners(event: string): Function[];
     hasListeners(event: string): boolean;
}

declare class pinus extends Emitter {
     data: Object;
     init(params: {}, cb: Function): void;
     disconnect(): void;
     notify(route: string, msg: {}): void;
     request(route: string, msg: {}, cb: Function): number;       //原来是 ：void 增加返回id
}

