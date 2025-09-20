
/**
 * 自动排版处理
 */
export abstract class LayoutCtrl {

    /**初始化 */
    public static init(): void {
        //防止 scroll view 在配置错误的情况下堆栈溢出
        const old = (cc.Layout.prototype as any)._doLayoutGrid;
        let count = 0;
        (cc.Layout.prototype as any)._doLayoutGrid = function () {
            count++;
            if (count < 128) {
                old.call(this);
            }
            else {
                count += 0; //只是方便调试
                console.warn('scroll view 递归超过128');
            }
            count--;
        };
    }
}