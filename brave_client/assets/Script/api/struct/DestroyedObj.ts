import { Api } from "../Api";

/**
 * 可释放对象
 */
 export abstract class DestroyedObj {

    /**已释放 */
    protected _destroyed = false;


    /**释放 */
    public destroy(): boolean {
        if (this._destroyed) {
            return false;
        }
        Api.offAll(this);
        this._destroyed = true;
        return true;
    }


    /**已释放 */
    public get destroyed() {
        return this._destroyed;
    }
}