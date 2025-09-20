import { Byte } from '../../api/io/Byte';
import { ITimer } from '../../api/timer/ITimer';
import { IAsync } from '../../api/event/IAsync';



/**称号属性枚举*/
export const enum E_PlayerTitleSnapshot {
	/**当前使用的称号*/
	CURRENT_USE = 0,
	/**枚举数量*/
	EnumCount = 1
}


/**称号*/
export class PlayerTitleSnapshot {
	/**事件ID*/
	public static readonly EVENT_ID = 'STRUCT_DATA_PLAYER_TITLE_SNAPSHOT_EVENT_ID';
	/**整体更新事件ID（部分只需要监听整体变化）*/
	public static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_PLAYER_TITLE_SNAPSHOT_TOTAL_EVENT_ID';
	/**缓存池*/
	private static POOL: PlayerTitleSnapshot[] = [];

	/**创建入口*/
	public static create(json?: string): PlayerTitleSnapshot {
		const c = this.POOL.pop() || new PlayerTitleSnapshot();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**当前使用的称号 (uint16)*/
	protected _currentUse: number;


	/**构建函数-私有，防止外部创建*/
	private constructor() {
	}


	/**释放*/
	public destroy(): void {
		if (this._destroyed) {
			return;
		}
		this._destroyed = true;
		this.resetProperty(true);
		if (PlayerTitleSnapshot.POOL.indexOf(this) === -1) {
			PlayerTitleSnapshot.POOL.push(this);
		}
	}

	/**当前使用的称号*/
	public get currentUse() {
		return this._currentUse;
	}


	/**当前使用的称号*/
	public set currentUse(v: number) {
		this._currentUse = v;
	}



	/**通过枚举获取值*/
	public getV(k: E_PlayerTitleSnapshot): any {
		switch (k) {
			case E_PlayerTitleSnapshot.CURRENT_USE: return this._currentUse;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_PlayerTitleSnapshot, v: any): void {
		switch (k) {
			case E_PlayerTitleSnapshot.CURRENT_USE: this._currentUse = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//当前使用的称号
		this._currentUse = 0;
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._currentUse) {
			json.currentUse = this._currentUse;
		}

		return toString ? JSON.stringify(json) : json;
	}


	/**反序列化*/
	public parse(jsonv: string | any): this {
		this.resetProperty();
		if (!jsonv) {
			return this;
		}
		const json = typeof (jsonv) === 'string' ? JSON.parse(jsonv) : jsonv;
		if (json.currentUse) {
			this._currentUse = json.currentUse;
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		byte.writeUint16(this._currentUse);
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		this._currentUse = byte.readUint16();
		return this;
	}


	/**克隆*/
	public clone(): PlayerTitleSnapshot {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = PlayerTitleSnapshot.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**处理更新*/
	public processUpdate(jsonv: string): void {
		if (!jsonv) {
			return;
		}

		const eventID = PlayerTitleSnapshot.EVENT_ID;
		const us = JSON.parse(jsonv);

		for (let i = 0, len = us.length; i < len;) {
			const idx = us[i];
			//当前使用的称号
			if (idx === E_PlayerTitleSnapshot.CURRENT_USE) {
				const oldv = this._currentUse;
				this._currentUse = us[i + 1];
				IAsync.dispatch(eventID, idx, this._currentUse, oldv);
				i += 2;
				continue;
			}

			console.error('[Struct Data] can not find enum in PlayerTitleSnapshot with idx = ' + idx + ', version maybe wrong.')
		}

		//全更事件
		ITimer.callLater(this, this.dispatchTotalUpdate);
	}


	/**比对不一致结果*/
	public getCompareInfo(other: PlayerTitleSnapshot): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];

		if (this._currentUse !== other._currentUse) {
			updates.push(E_PlayerTitleSnapshot.CURRENT_USE, this._currentUse);
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}


	/**全部更新*/
	protected dispatchTotalUpdate(): void {
		IAsync.dispatch(PlayerTitleSnapshot.TOTAL_EVENT_ID, this.getV(0));
	}

}
