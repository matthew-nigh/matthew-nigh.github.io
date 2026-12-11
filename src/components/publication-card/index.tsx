import { Fragment } from 'react';
import { publicationPath, PublicationView } from '../../utils/publications';
import { directoryIndex } from '../../utils/preview';
import { skeleton } from '../../utils';

const PublicationCard = ({
  publications,
  loading,
  scholarUrl,
}: {
  publications: PublicationView[];
  loading: boolean;
  scholarUrl?: string;
}) => {
  const renderSkeleton = () => {
    const array = [];
    for (let index = 0; index < publications.length; index++) {
      array.push(
        <div className="card shadow-lg compact bg-base-100" key={index}>
          <div className="p-8 h-full w-full">
            <div className="flex items-center flex-col">
              <div className="w-full">
                <div className="px-4">
                  <div className="text-center w-full">
                    <h3 className="mb-2">
                      {skeleton({
                        widthCls: 'w-32',
                        heightCls: 'h-8',
                        className: 'mb-2 mx-auto',
                      })}
                    </h3>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>,
      );
    }

    return array;
  };

  const renderPublications = () => {
    return publications.map((item) => {
      const detailsHref = `${import.meta.env.BASE_URL}${publicationPath(item.slug)}${directoryIndex}`;

      return (
        <div
          className="card relative shadow-lg compact bg-base-100"
          key={item.id}
        >
          <div className="px-8 pt-8 pb-2 flex-1 w-full">
            <div className="flex items-center flex-col">
              <div className="w-full">
                <div className="px-4">
                  <div className="text-center w-full">
                    {item.badges.length > 0 && (
                      <div className="mb-2 flex flex-wrap justify-center gap-2">
                        {item.badges.map((badge) => (
                          <span
                            key={badge}
                            className="badge badge-outline badge-sm"
                          >
                            {badge}
                          </span>
                        ))}
                      </div>
                    )}
                    <h3 className="font-medium mb-2">
                      <a
                        className="text-base-content/60 after:absolute after:inset-0 after:z-[1] after:rounded-box after:content-[''] focus-visible:after:outline focus-visible:after:outline-2"
                        href={detailsHref}
                      >
                        {item.title}
                      </a>
                    </h3>
                    {(item.venue || item.year) && (
                      <p className="text-base-content opacity-50 text-sm">
                        {[item.venue, item.year].filter(Boolean).join(' ')}
                      </p>
                    )}
                    {item.authors.length > 0 && (
                      <p className="text-base-content opacity-50 text-sm">
                        Authors:{' '}
                        {item.authors.map((author, index) => (
                          <Fragment key={`${author}-${index}`}>
                            {index > 0 && ', '}
                            {author === 'Matthew Nigh' ? (
                              <strong>{author}</strong>
                            ) : (
                              author
                            )}
                          </Fragment>
                        ))}
                      </p>
                    )}
                    {item.description && (
                      <p className="mt-2 text-base-content text-opacity-60 text-sm text-justify">
                        {item.description}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="mx-auto mb-8 flex flex-wrap justify-center gap-x-2 gap-y-2 text-sm">
            <a
              className="link relative z-10 inline-flex min-h-[30px] items-center px-2"
              href={detailsHref}
              aria-label={`Details for ${item.title}`}
            >
              Details
            </a>
            {item.link && (
              <a
                className="link relative z-10 inline-flex min-h-[30px] items-center px-2"
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
              >
                Full Publication
              </a>
            )}
          </div>
        </div>
      );
    });
  };

  return (
    <Fragment>
      <div id="publications" className="col-span-1 lg:col-span-2">
        <div className="grid grid-cols-2 gap-6">
          <div className="col-span-2">
            <div className="card compact bg-base-100 shadow bg-opacity-40">
              <div className="card-body">
                <div className="mx-3 flex items-center justify-between mb-2">
                  <h2 className="card-title">
                    {loading ? (
                      skeleton({ widthCls: 'w-40', heightCls: 'h-8' })
                    ) : (
                      <span className="text-base-content opacity-70">
                        Publications
                      </span>
                    )}
                  </h2>
                  {!loading && scholarUrl && (
                    <a
                      href={scholarUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="link text-sm"
                    >
                      Google Scholar
                    </a>
                  )}
                </div>
                <div className="col-span-2">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {loading ? renderSkeleton() : renderPublications()}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Fragment>
  );
};

export default PublicationCard;
