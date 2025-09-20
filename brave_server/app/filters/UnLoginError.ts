
/**
 * 未登陆错误
 */
export class UnLoginError implements Error {
    /**未登陆通用返回 */
    public static instance = new UnLoginError();

    name: string = 'unlogin';
    message: string = 'need login.';
    stack?: string;
}