
import Decimal from "decimal.js";
import { MyDecimal } from "../../api/decimal/MyDecimal";
import { SE_Component } from "./SE_Component";

/**
 * 循环行为
 */
export abstract class SE_LoopAction extends SE_Component {

    /**更新间隔 */
    protected actionDuration = MyDecimal.ZERO;
    /**下次释放时间 */
    protected nextActionDelay = MyDecimal.ZERO;


    public update(dt: number): void {
        this.nextActionDelay = this.nextActionDelay.sub(dt);
    }


    public process(): void {
        if ( this.nextActionDelay.lessThanOrEqualTo(MyDecimal.ZERO)) {
            this.loopAction();
            this.nextActionDelay = this.nextActionDelay.add(this.getActionDuration());
        }
    }


    /**
     * 更新间隔
     * @returns 
     */
    protected getActionDuration(): Decimal {
        return this.actionDuration;
    }


    /**
     * 设置循环参数
     * @param duration 
     * @param delay 
     * @returns 
     */
    protected setLoopTime(
        duration: Decimal,
        delay = duration
    ): this {

        this.actionDuration = duration;
        this.nextActionDelay = delay;

        return this;
    }


    /**
     * 循环行为
     */
    protected abstract loopAction(): void;
}