
/**定时器 */
export class ITimer {


    /**
     * 延迟执行（在服务端就直接执行了）
     * @param caller 
     * @param method 
     * @param args 
     */
    public static callLater(caller: any, method: Function, args?: any[]): void {
        if (method) {
            if (args) {
                method.apply(caller, args);
            }
            else {
                method.call(caller);
            }
        }
    }


    /**获取当前的服务器格林尼治时间时间 (ms)*/
    public static getServerTime(): number {
        return Date.now();
    }


    /**
     * 睡眠
     * @param ms 
     * @returns 
     */
    public static async sleep(ms: number) {
        return new Promise((resolve) => {
            setTimeout(resolve, ms);
        });
    }
}