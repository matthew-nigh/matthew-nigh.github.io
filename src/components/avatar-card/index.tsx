import { FALLBACK_IMAGE } from '../../constants';
import { Profile } from '../../interfaces/profile';
import { skeleton } from '../../utils';
import ThemeChanger from '../theme-changer';

interface AvatarCardProps {
  theme: string;
  setTheme: (theme: string) => void;
  disableThemeSwitch: boolean;
  profile: Profile | null;
  loading: boolean;
  avatarRing: boolean;
  resumeFileUrl?: string;
}

/**
 * Renders an AvatarCard component.
 * @param profile - The profile object.
 * @param loading - A boolean indicating if the profile is loading.
 * @param avatarRing - A boolean indicating if the avatar should have a ring.
 * @param resumeFileUrl - The URL of the resume file.
 * @returns JSX element representing the AvatarCard.
 */
const AvatarCard: React.FC<AvatarCardProps> = ({
  theme,
  setTheme,
  disableThemeSwitch,
  profile,
  loading,
  avatarRing,
  resumeFileUrl,
}): JSX.Element => {
  return (
    <div className="card relative shadow-lg compact bg-base-100">
      {!disableThemeSwitch && (
        <div className="absolute top-2 right-2 z-10">
          <ThemeChanger theme={theme} setTheme={setTheme} />
        </div>
      )}
      <div className="grid place-items-center py-8">
        {loading || !profile ? (
          <div className="avatar opacity-90">
            <div className="mb-8 rounded-full w-32 h-32">
              {skeleton({
                widthCls: 'w-full',
                heightCls: 'h-full',
                shape: '',
              })}
            </div>
          </div>
        ) : (
          <div className="avatar opacity-90">
            <div
              className={`mb-8 rounded-full w-32 h-32 ${
                avatarRing
                  ? 'ring ring-primary ring-offset-base-100 ring-offset-2'
                  : ''
              }`}
            >
              <img
                src={
                  profile.avatar
                    ? profile.avatar.replace(/^\//, import.meta.env.BASE_URL)
                    : FALLBACK_IMAGE
                }
                alt={profile.name}
              />
            </div>
          </div>
        )}
        <div className="text-center mx-auto px-8">
          <h1 className="font-bold text-2xl">
            {loading || !profile ? (
              skeleton({ widthCls: 'w-48', heightCls: 'h-8' })
            ) : (
              <span className="text-base-content opacity-70">
                {profile.name}
              </span>
            )}
          </h1>
          {loading || !profile ? (
            skeleton({ widthCls: 'w-48', heightCls: 'h-5', className: 'mt-3' })
          ) : (
            <p className="mt-3 text-base-content text-opacity-60 font-mono">
              {profile.bio}
            </p>
          )}
        </div>
        {resumeFileUrl &&
          (loading ? (
            <div className="mt-6">
              {skeleton({ widthCls: 'w-40', heightCls: 'h-8' })}
            </div>
          ) : resumeFileUrl.toUpperCase().startsWith('TODO') ? (
            <button
              type="button"
              className="btn btn-outline btn-sm text-xs mt-6 opacity-50"
              disabled
              title="TODO: add a Google Drive CV link"
            >
              View CV (TODO)
            </button>
          ) : (
            <a
              href={resumeFileUrl}
              target="_blank"
              className="btn btn-outline btn-sm text-xs mt-6 opacity-50"
              rel="noreferrer"
            >
              View CV
            </a>
          ))}
      </div>
    </div>
  );
};

export default AvatarCard;
