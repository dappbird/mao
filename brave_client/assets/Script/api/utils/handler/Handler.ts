import { ComHandler } from "./ComHandler";

/**事件处理器类。
 * 使用 Handler.create() 方法从对象池创建，减少对象创建消耗。
 * 创建的 Handler 对象不再使用后，可以使用 Handler.recover() 将其回收到对象池，回收后不要再使用此对象，否则会导致不可预料的错误。
*/
export class Handler extends ComHandler {
    /** 表示是否只执行一次。如果为true，回调后执行recover()进行回收，回收后会被再利用，默认为false 。*/
    public once = false;
    /**分配的ID */
    protected _id = 0;

    /**防止外部创建*/
    private constructor() {
        super();
    }

    /**
     * 设置此对象的指定属性值。
     * @param	caller 执行域(this)。
     * @param	method 回调方法。
     * @param	args 携带的参数。
     * @param	once 是否只执行一次，如果为true，执行后执行recover()进行回收。
     * @return  返回 handler 本身。
     */
    protected setTo(caller: any, method: Function, args: any[], once = false): Handler {
        this._id = Handler._gid++;
        this.caller = caller;
        this.method = method;
        this.args = args;
        this.once = once;
        return this;
    }

    /**获取标识ID */
    public getId(): number {
        return this._id;
    }


    /**
     * 执行处理器
     * @param data 
     * @param withClear 
     * @returns 
     */
    public runWith(data: any, withClear = false): any {
        const id = this._id;
        const result = super.runWith(data, withClear);
        if (this._id === id && this.once) {
            this.recover(); //回收
        }
        return result;
    }

    /**清理并回收到 Handler 对象池内*/
    public recover(): void {
        if (this._id > 0) {
            this._id = 0;
            Handler._pool.push(this.destroy());
        }
    }

    /////////////////////////////////////////////////////////////////////

    /**ID */
    private static _gid = 1;
    /**handler对象池*/
    private static _pool: Handler[] = [];

    /**
     * 从对象池内创建一个Handler，默认会执行一次并立即回收，如果不需要自动回收，设置once参数为false。
     * @param	caller 执行域(this)。
     * @param	method 回调方法。
     * @param	args 携带的参数。
     * @param	once 是否只执行一次，如果为true，回调后执行recover()进行回收，默认为true。
     * @return  返回创建的handler实例。
     */
    public static create(caller: any, method: Function, args?: any[], once = true): Handler {
        const h = this._pool.length ? this._pool.pop() : (new Handler());
        h.setTo(caller, method, args, once);
        return h;
    }
}