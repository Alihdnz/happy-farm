'use client';

import { useState, type FormEvent } from 'react';
import { assetManifest } from '@/game/assets';
import { Sprite } from './Sprite';
import styles from './AuthScreen.module.scss';

type AuthScreenProps = {
  busy: boolean;
  error: string;
  onSubmit: (mode: 'login' | 'register', values: { name: string; email: string; password: string }) => void;
  onGuest: () => void;
  onClearError: () => void;
};

export function AuthScreen({ busy, error, onSubmit, onGuest, onClearError }: AuthScreenProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [values, setValues] = useState({ name: '', email: '', password: '' });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit(authMode, values);
  };

  return (
    <main className={styles.authPage}>
      {/* Scenic Classic Farm Backdrop */}
      <div className={styles.scenery} aria-hidden="true">
        <div className={styles.sunOrb} />
        <div className={styles.cloudOne} />
        <div className={styles.cloudTwo} />
        <div className={styles.hillsBack} />
        <div className={styles.hillsFront} />
        <Sprite src={assetManifest.props.house} className={styles.bgHouse} />
        <Sprite src={assetManifest.animals.galinha.ready} className={styles.bgChicken} />
        <Sprite src={assetManifest.crops.girassol.ready} className={styles.bgSunflower} />
        <Sprite src={assetManifest.crops.morango.ready} className={styles.bgStrawberry} />
      </div>

      {/* Responsive Auth Card */}
      <section className={styles.card}>
        <div className={styles.brand}>
          <Sprite src={assetManifest.crops.girassol.ready} className={styles.brandIcon} />
          <div>
            <strong>Colheita Feliz</strong>
            <span>Edição Comunidade · Ouro do Jogo</span>
          </div>
        </div>

        <h1>{authMode === 'login' ? 'Sua fazenda está te esperando!' : 'Plante uma nova história!'}</h1>
        <p className={styles.intro}>
          {authMode === 'login'
            ? 'Entre para cuidar dos canteiros, colher frutas e flores e visitar vizinhos.'
            : 'Comece do zero com 6 canteiros e 4 sementes de milho para fazer seu ouro girar!'}
        </p>

        <form className={styles.form} onSubmit={handleSubmit}>
          {authMode === 'register' && (
            <label>
              <span>Nome na fazenda</span>
              <input
                value={values.name}
                onChange={(e) => setValues({ ...values, name: e.target.value })}
                placeholder="Ex.: Clara"
                minLength={2}
                maxLength={32}
                required
              />
            </label>
          )}
          <label>
            <span>E-mail</span>
            <input
              type="email"
              autoComplete="email"
              value={values.email}
              onChange={(e) => setValues({ ...values, email: e.target.value })}
              placeholder="voce@email.com"
              required
            />
          </label>
          <label>
            <span>Senha</span>
            <input
              type="password"
              autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
              value={values.password}
              onChange={(e) => setValues({ ...values, password: e.target.value })}
              placeholder="Mínimo 8 caracteres"
              minLength={authMode === 'register' ? 8 : 1}
              required
            />
          </label>

          {error && <p className={styles.error}>{error}</p>}

          <button type="submit" disabled={busy} className={styles.primaryBtn}>
            {busy ? 'Entrando…' : authMode === 'login' ? 'Entrar na fazenda' : 'Criar minha fazenda'} →
          </button>
        </form>

        <div className={styles.switchRow}>
          {authMode === 'login' ? 'Ainda não tem fazenda?' : 'Já tem uma conta?'}{' '}
          <button
            type="button"
            onClick={() => {
              setAuthMode(authMode === 'login' ? 'register' : 'login');
              onClearError();
            }}
          >
            {authMode === 'login' ? 'Criar conta' : 'Fazer login'}
          </button>
        </div>

        <div className={styles.divider}>
          <i /> ou <i />
        </div>

        <button type="button" className={styles.guestBtn} onClick={onGuest}>
          <Sprite src={assetManifest.hud.warehouse} className={styles.guestIcon} />
          Jogar como visitante (offline)
        </button>

        <p className={styles.demoHint}>
          Quer testar a conta demo?{' '}
          <button
            type="button"
            onClick={() => {
              setAuthMode('login');
              setValues({ name: '', email: 'demo@colheitafeliz.app', password: 'fazenda123' });
              onClearError();
            }}
          >
            Preencher login demo
          </button>
        </p>

        <footer className={styles.note}>
          Economia 100% em moedas de ouro do jogo. Sem microtransações.
        </footer>
      </section>
    </main>
  );
}
