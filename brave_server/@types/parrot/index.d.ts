/**
 * 不带路由参数的远程调用代理
 */
interface RemoterProxy<F> {
    /**
     * 使用默认路由参数null调用rpc
     */
    defaultRoute: F;

    /**
     * 路由到serverId服务器，并返回rpc函数
     * notify： 只发送消息，不接收返回，节省一次通信。
     *  (notify只有tcp的rpc协议支持.其它协议不要使用 notify)
     */
    to(serverId: string, notify?: boolean): F;

    /**
     * 广播到所有定义了这个remoter的服务器
     */
    broadcast: F;
}

type Params<T> = T extends (...args: any[]) => any ? Parameters<T> : never;

type AsyncResult<T> = T extends (...args: any[]) => any ? ReturnType<T> : never;

/**
 * 带路由参数的远程调用代理
 */
interface RemoterProxyWithRoute<ROUTE, F> extends RemoterProxy<F> {
    /**
     * 路由到routeParam，并返回rpc调用函数
     * notify： 只发送消息，不接收返回，节省一次通信。
     * (notify只有tcp的rpc协议支持.其它rpc协议不要使用 notify)
     */
    route(routeParam: ROUTE, notify?: boolean): F;

    // 兼容老的写法
    (routeParam: ROUTE, ...args: Params<F>): AsyncResult<F>;

    toServer(serverId: string, ...args: any[]): Promise<any>;

    toServer(serverId: '*', ...args: any[]): Promise<any[]>;
}

type RemoterClass<ROUTE, T> = {
    [P in keyof T]?: RemoterProxyWithRoute<ROUTE, T[P]>;
};