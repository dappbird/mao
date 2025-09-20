import { Pool } from "../../utils/Pool";


/**战斗属性数值信息*/
export class DPCallInfo {
    /**调用者 */
    public caller: any = null;
    /**调用函数 */
    public func: Function = null;
    /**优先级 */
    public priority: number = null;

    /**释放 */
    public destroy(): void {
        this.caller = null;
        this.func = null;
        Pool.recoverByClass(this);
    }
}
