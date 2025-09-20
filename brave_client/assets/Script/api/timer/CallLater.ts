import { ComHandler } from '../utils/handler/ComHandler';

/**延迟调用（每帧渲染之前）*/
export class CallLater {

    /**系统默认的延迟回调 */
    public static sysCallLater = new CallLater();

    /**句柄缓存池 */
    private handlerPool: ComHandler[] = [];
    /**工作状态句柄列表 */
    private workHandler: ComHandler[] = [];
    /**当前句柄映射表 */
    private handlerMap: { [key: string]: ComHandler } = {};

    /**构造函数，全系统应该只需要一个，所以不允许外部创建 */
    private constructor() {
    }

    /**帧循环处理函数*/
    public update(): void {
        const works = this.workHandler;
        let len = works.length;
        if (len === 0) {
            return;
        }

        const pool = this.handlerPool;
        const map = this.handlerMap;
        let i = 0;

        while (true) {
            for (; i < len; i++) {
                const handler = works[i];
                delete map[handler.key];
                if (handler.method) {
                    handler.run(true);
                }
                pool.push(handler);
            }

            //call later过程中可能会继续添加call later
            if (len < works.length) {
                len = works.length;
            }
            else {
                break;
            }
        }

        works.length = 0;
    }

    /** 获取句柄 */
    private getHandler(caller: any, method: any): ComHandler {
        const key = ComHandler.getHandlerKey(caller, method);
        return this.handlerMap[key]
    }

    /**
     * 延迟执行。
     * @param	caller 执行域(this)。
     * @param	method 定时器回调函数。
     * @param	args 回调参数。
     */
    public callLater(caller: any, method: Function, args?: any[]): void {
        if (this.getHandler(caller, method)) {
            return;
        }

        const handler = this.handlerPool.length > 0 ? this.handlerPool.pop() : (new ComHandler());
        const key = ComHandler.getHandlerKey(caller, method);

        //设置属性
        handler.key = key;
        handler.caller = caller;
        handler.method = method;
        handler.args = args;

        //索引handler
        this.handlerMap[key] = handler;
        this.workHandler.push(handler);
    }

    /**
     * 立即执行 callLater 。
     * @param	caller 执行域(this)。
     * @param	method 定时器回调函数。
     */
    public runCallLater(caller: any, method: Function): void {
        const handler = this.getHandler(caller, method);
        if (handler && handler.method) {
            delete this.handlerMap[handler.key];
            handler.run(true);
        }
    }
}