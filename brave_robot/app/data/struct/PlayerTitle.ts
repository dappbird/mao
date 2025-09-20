import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';
import { ITimer } from '../../api/timer/ITimer';
import { IAsync } from '../../api/event/IAsync';
import { MathUtils } from '../../api/math/MathUtils';



/**称号属性枚举*/
export const enum E_PlayerTitle {
	/**当前使用的称号*/
	CURRENT_USE = 0,
	/**已取得的称号<id, time>*/
	GET_TIME = 1,
	/**枚举数量*/
	EnumCount = 2
}


/**称号*/
export class PlayerTitle {
	/**事件ID*/
	public static readonly EVENT_ID = 'STRUCT_DATA_PLAYER_TITLE_EVENT_ID';
	/**整体更新事件ID（部分只需要监听整体变化）*/
	public static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_PLAYER_TITLE_TOTAL_EVENT_ID';
	/**缓存池*/
	private static POOL: PlayerTitle[] = [];

	/**创建入口*/
	public static create(json?: string): PlayerTitle {
		const c = this.POOL.pop() || new PlayerTitle();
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
	/**已取得的称号<id, time> (uint16, long)*/
	protected _getTime: HashMap<number, number> = null;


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
		if (PlayerTitle.POOL.indexOf(this) === -1) {
			PlayerTitle.POOL.push(this);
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


	/**设置已取得的称号<id, time>*/
	public putGetTime(k: number, v: number): number {
		const ov = this._getTime.put(k, v);
		return ov || 0;
	}


	/**获取已取得的称号<id, time>*/
	public getGetTime(k: number) {
		return this._getTime.get(k) || 0;
	}


	/**删除已取得的称号<id, time>*/
	public removeGetTime(k: number): number {
		const ov = this._getTime.remove(k);
		return ov || 0;
	}


	/**获取已取得的称号<id, time>映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getGetTimeKeys(): number[] {
		return this._getTime.getKeys();
	}


	/**获取已取得的称号<id, time>映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getGetTimeValues(): number[] {
		return this._getTime.getValues();
	}


	/**清空已取得的称号<id, time>映射表*/
	public clearGetTimeMap(): void {
		this._getTime.clear();
	}



	/**通过枚举获取值*/
	public getV(k: E_PlayerTitle): any {
		switch (k) {
			case E_PlayerTitle.CURRENT_USE: return this._currentUse;
			case E_PlayerTitle.GET_TIME: return this._getTime;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_PlayerTitle, v: any): void {
		switch (k) {
			case E_PlayerTitle.CURRENT_USE: this._currentUse = v; break;
			case E_PlayerTitle.GET_TIME: this._getTime = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//当前使用的称号
		this._currentUse = 0;
		//已取得的称号<id, time>
		if (this._getTime) {
			this._getTime.clear();
		}
		else {
			this._getTime = new HashMap<number, number>();
		}
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._currentUse) {
			json.currentUse = this._currentUse;
		}
		if (this._getTime.size() > 0) {
			const ks = this._getTime.getKeys();
			const vs = this._getTime.getValues();
			json.getTime = [ks, vs];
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
		if (json.getTime) {
			const ks: number[] = json.getTime[0];
			const vs: number[] = json.getTime[1];
			if (ks && vs && ks.length === vs.length) {	//json
				this._getTime.setKeyAndValueList(ks, vs);
			}
			else if (json.getTime.getKeys && json.getTime.getValues) {	//结构体
				const ks2 = json.getTime.getKeys();
				const vs2 = json.getTime.getValues();
				if (ks2 && vs2 && ks2.length === vs2.length) {
					for (let i = 0, len = vs2.length; i < len; i++) {
						this._getTime.put(ks2[i], vs2[i]);	//重新添加，防止数据公用后被释放导致bug
					}
				}
			}
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		byte.writeUint16(this._currentUse);
		//已取得的称号<id, time>
		{
			const ks = this._getTime.getKeys();
			const vs = this._getTime.getValues();
			const len = ks.length;
			byte.writeUint16(len);
			for (let i = 0; i < len; i++) {
				byte.writeUint16(ks[i]);
				byte.writeLongNumber(vs[i]);
			}
		}
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		this._currentUse = byte.readUint16();
		//已取得的称号<id, time>
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readUint16();
				const v = byte.readLongNumber();
				this._getTime.put(k, v);
			}
		}
		return this;
	}


	/**克隆*/
	public clone(): PlayerTitle {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = PlayerTitle.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**处理更新*/
	public processUpdate(jsonv: string): void {
		if (!jsonv) {
			return;
		}

		const eventID = PlayerTitle.EVENT_ID;
		const us = JSON.parse(jsonv);

		for (let i = 0, len = us.length; i < len;) {
			const idx = us[i];
			//当前使用的称号
			if (idx === E_PlayerTitle.CURRENT_USE) {
				const oldv = this._currentUse;
				this._currentUse = us[i + 1];
				IAsync.dispatch(eventID, idx, this._currentUse, oldv);
				i += 2;
				continue;
			}

			//已取得的称号<id, time>
			if (idx === E_PlayerTitle.GET_TIME) {
				const k: number = us[i + 1];
				const newv :number = us[i + 2];
				const oldv = this.putGetTime(k, newv);
				IAsync.dispatch(eventID, idx, k, newv, oldv);
				i += 3;
				continue;
			}

			console.error('[Struct Data] can not find enum in PlayerTitle with idx = ' + idx + ', version maybe wrong.')
		}

		//全更事件
		ITimer.callLater(this, this.dispatchTotalUpdate);
	}


	/**比对不一致结果*/
	public getCompareInfo(other: PlayerTitle): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];

		if (this._currentUse !== other._currentUse) {
			updates.push(E_PlayerTitle.CURRENT_USE, this._currentUse);
		}

		//已取得的称号<id, time>
		{
			const idx = E_PlayerTitle.GET_TIME;
			const ks1 = this._getTime.getKeys();
			const ks2 = other._getTime.getKeys();
			const vs1 = this._getTime.getValues();
			const vs2 = other._getTime.getValues();
			const rs = MathUtils.intersectSortedArray(ks1, ks2, vs1, vs2);
			if (rs[0].length > 0) {
				const list = rs[0];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getGetTime(k);
					updates.push(idx, k, newv);
				}
			}
			if (rs[1].length > 0) {
				const list = rs[1];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getGetTime(k);
					updates.push(idx, k, newv);
				}
			}
			if (rs[2].length > 0) {
				const list = rs[2];
				for (let i = 0, len = list.length; i < len; i++) {
					updates.push(idx, list[i], 0);
				}
			}
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}


	/**全部更新*/
	protected dispatchTotalUpdate(): void {
		IAsync.dispatch(PlayerTitle.TOTAL_EVENT_ID, this.getV(0));
	}

}
